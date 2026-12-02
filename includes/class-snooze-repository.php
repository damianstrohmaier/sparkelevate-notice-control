<?php
/**
 * Storage for snoozed notices.
 *
 * @package SparkElevateNoticeControl
 */

namespace SparkElevate\NoticeControl;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Persists snoozed notices in a single, non-autoloaded site option.
 *
 * Entry shape:
 * array(
 *   'id'         => string  32-char fingerprint (see Notice_Interceptor),
 *   'name'       => string  human-readable source name ("SEO Suite"),
 *   'source'     => string  source identifier ("seo-suite/seo-suite.php"),
 *   'css_class'  => string  original class attribute of the notice,
 *   'excerpt'    => string  plain-text excerpt,
 *   'html'       => string  sanitized original markup for previews,
 *   'created'    => int     Unix timestamp,
 *   'created_by' => int     user ID,
 *   'expires'    => int|null Unix timestamp, null = permanent,
 *   'scope'      => array   see Scope,
 * )
 */
class Snooze_Repository {

	/**
	 * Option name.
	 */
	const OPTION = 'sparkelevate_notice_control_snoozes';

	/**
	 * Hard cap on stored entries to keep the option lean on any site size.
	 */
	const MAX_ENTRIES = 500;

	/**
	 * Request-level cache of pruned entries.
	 *
	 * @var array|null
	 */
	private $entries = null;

	/**
	 * Returns all non-expired entries, newest first.
	 *
	 * @return array
	 */
	public function all() {
		if ( null !== $this->entries ) {
			return $this->entries;
		}

		$stored = get_option( self::OPTION, array() );

		if ( ! is_array( $stored ) ) {
			$stored = array();
		}

		$now     = time();
		$changed = false;
		$entries = array();

		foreach ( $stored as $entry ) {
			if ( ! is_array( $entry ) || empty( $entry['id'] ) ) {
				$changed = true;
				continue;
			}

			// Lazy cleanup: expired snoozes fall out the next time the list
			// is read, which is exactly when the notice reappears.
			if ( isset( $entry['expires'] ) && null !== $entry['expires'] && (int) $entry['expires'] <= $now ) {
				$changed = true;
				continue;
			}

			$entries[ $entry['id'] ] = $entry;
		}

		if ( $changed ) {
			$this->persist( $entries );
		}

		$this->entries = $entries;

		return $this->entries;
	}

	/**
	 * Returns a single entry.
	 *
	 * @param string $id Entry ID.
	 * @return array|null
	 */
	public function get( $id ) {
		$entries = $this->all();

		return isset( $entries[ $id ] ) ? $entries[ $id ] : null;
	}

	/**
	 * Inserts or replaces an entry.
	 *
	 * @param array $entry Entry array (must contain 'id').
	 * @return bool Whether the entry was stored.
	 */
	public function save( array $entry ) {
		if ( empty( $entry['id'] ) ) {
			return false;
		}

		$entries = $this->all();

		if ( ! isset( $entries[ $entry['id'] ] ) && count( $entries ) >= self::MAX_ENTRIES ) {
			return false;
		}

		$entries[ $entry['id'] ] = $entry;

		// Newest first, so the dashboard shows recent snoozes on top.
		uasort(
			$entries,
			static function ( $a, $b ) {
				return (int) $b['created'] <=> (int) $a['created'];
			}
		);

		$this->persist( $entries );

		return true;
	}

	/**
	 * Deletes one entry.
	 *
	 * @param string $id Entry ID.
	 * @return bool Whether the entry existed.
	 */
	public function delete( $id ) {
		$entries = $this->all();

		if ( ! isset( $entries[ $id ] ) ) {
			return false;
		}

		unset( $entries[ $id ] );
		$this->persist( $entries );

		return true;
	}

	/**
	 * Deletes several entries at once.
	 *
	 * @param string[] $ids Entry IDs.
	 * @return int Number of deleted entries.
	 */
	public function delete_many( array $ids ) {
		$entries = $this->all();
		$deleted = 0;

		foreach ( $ids as $id ) {
			if ( isset( $entries[ $id ] ) ) {
				unset( $entries[ $id ] );
				++$deleted;
			}
		}

		if ( $deleted > 0 ) {
			$this->persist( $entries );
		}

		return $deleted;
	}

	/**
	 * Returns the entries a user is allowed to see and manage.
	 *
	 * Administrators manage everything; everybody else only the snoozes
	 * they created themselves.
	 *
	 * @param int $user_id User ID.
	 * @return array
	 */
	public function visible_to_user( $user_id ) {
		$entries = $this->all();

		if ( user_can( $user_id, 'manage_options' ) ) {
			return $entries;
		}

		return array_filter(
			$entries,
			static function ( $entry ) use ( $user_id ) {
				return (int) $entry['created_by'] === (int) $user_id;
			}
		);
	}

	/**
	 * Returns the IDs of all notices hidden for the given user right now.
	 *
	 * @param int $user_id User ID.
	 * @return string[]
	 */
	public function hidden_ids_for_user( $user_id ) {
		$user = get_userdata( $user_id );

		if ( ! $user instanceof \WP_User ) {
			return array();
		}

		$ids = array();

		foreach ( $this->all() as $entry ) {
			if ( Scope::applies_to( $entry['scope'], $user ) ) {
				$ids[] = $entry['id'];
			}
		}

		return $ids;
	}

	/**
	 * Writes the entries back to the option and refreshes the cache.
	 *
	 * @param array $entries Entries keyed by ID.
	 */
	private function persist( array $entries ) {
		$this->entries = $entries;

		// Stored as a plain list; keys are rebuilt on read.
		update_option( self::OPTION, array_values( $entries ), false );
	}
}
