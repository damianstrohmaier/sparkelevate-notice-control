<?php
/**
 * Intercepts admin notices.
 *
 * @package SparkElevateNoticeControl
 */

namespace SparkElevate\NoticeControl;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Wraps every callback registered on the admin notice hooks so each
 * notice can be attributed to its source, fingerprinted, hidden when
 * snoozed, and annotated for the JavaScript layer that renders the
 * snooze control.
 *
 * WordPress has no API for individual notices, so this uses the same
 * approach as all notice managers: buffer each callback's output and
 * post-process the generated markup.
 */
class Notice_Interceptor {

	/**
	 * The hooks WordPress renders admin notices on.
	 *
	 * @var string[]
	 */
	const HOOKS = array( 'network_admin_notices', 'user_admin_notices', 'admin_notices', 'all_admin_notices' );

	/**
	 * Snooze repository.
	 *
	 * @var Snooze_Repository
	 */
	private $repository;

	/**
	 * IDs of notices hidden for the current user.
	 *
	 * @var string[]
	 */
	private $hidden_ids = array();

	/**
	 * Constructor.
	 *
	 * @param Snooze_Repository $repository Snooze repository.
	 */
	public function __construct( Snooze_Repository $repository ) {
		$this->repository = $repository;
	}

	/**
	 * Registers the wrapping step.
	 */
	public function register() {
		// in_admin_header fires right before the notice hooks, so all
		// callbacks registered up to that point get wrapped. Callbacks
		// added even later simply pass through unmodified.
		add_action( 'in_admin_header', array( $this, 'wrap_notice_callbacks' ), 0 );
	}

	/**
	 * Replaces each registered notice callback with a buffering wrapper.
	 */
	public function wrap_notice_callbacks() {
		// Without DOM support the plugin degrades gracefully: notices are
		// shown as usual, only without the snooze control.
		if ( ! class_exists( '\DOMDocument' ) ) {
			return;
		}

		$this->hidden_ids = $this->repository->hidden_ids_for_user( get_current_user_id() );

		global $wp_filter;

		foreach ( self::HOOKS as $hook ) {
			if ( ! isset( $wp_filter[ $hook ] ) || ! $wp_filter[ $hook ] instanceof \WP_Hook ) {
				continue;
			}

			foreach ( $wp_filter[ $hook ]->callbacks as $priority => $callbacks ) {
				foreach ( $callbacks as $key => $callback ) {
					$original = $callback['function'];
					$source   = Source_Resolver::resolve( $original );

					$wp_filter[ $hook ]->callbacks[ $priority ][ $key ]['function'] = function () use ( $original, $source ) {
						$args = func_get_args();

						ob_start();
						call_user_func_array( $original, $args );
						$html = (string) ob_get_clean();

						// Re-emits third-party notice markup that WordPress was about to
						// print anyway; this plugin only removes or annotates elements.
						echo $this->process_output( $html, $source ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
					};
				}
			}
		}
	}

	/**
	 * Removes snoozed notices from a callback's output and annotates the
	 * remaining ones with the data the snooze UI needs.
	 *
	 * @param string $html   Output produced by one notice callback.
	 * @param array  $source Source description of that callback.
	 * @return string
	 */
	public function process_output( $html, array $source ) {
		if ( '' === trim( $html ) || false === stripos( $html, '<div' ) ) {
			return $html;
		}

		$previous = libxml_use_internal_errors( true );

		$document = new \DOMDocument();
		$document->loadHTML(
			'<html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"></head><body>' . $html . '</body></html>'
		);

		libxml_clear_errors();
		libxml_use_internal_errors( $previous );

		$xpath = new \DOMXPath( $document );

		// Matches the standard notice containers: .notice, .updated and the
		// legacy .error (exact class token, so .notice-error is not doubled).
		$query = "//div[contains(concat(' ', normalize-space(@class), ' '), ' notice ')"
			. " or contains(concat(' ', normalize-space(@class), ' '), ' updated ')"
			. " or contains(concat(' ', normalize-space(@class), ' '), ' error ')]";

		$nodes = $xpath->query( $query );

		if ( ! $nodes instanceof \DOMNodeList || 0 === $nodes->length ) {
			return $html;
		}

		$changed = false;

		foreach ( $nodes as $node ) {
			$text = $node->textContent;
			$id   = self::fingerprint( $text, $source['id'] );

			if ( in_array( $id, $this->hidden_ids, true ) ) {
				$node->parentNode->removeChild( $node );
				$changed = true;
				continue;
			}

			$css_class = $node->getAttribute( 'class' );
			$protected = Protection::is_protected( $source, $css_class, $text );

			$node->setAttribute(
				'data-sparkelevate-notice-control',
				(string) wp_json_encode(
					array(
						'id'        => $id,
						'source'    => $source['id'],
						'name'      => $source['name'],
						'protected' => $protected,
					)
				)
			);

			$changed = true;
		}

		if ( ! $changed ) {
			return $html;
		}

		$body = $document->getElementsByTagName( 'body' )->item( 0 );

		if ( null === $body ) {
			return $html;
		}

		$output = '';

		foreach ( $body->childNodes as $child ) {
			$output .= $document->saveHTML( $child );
		}

		return $output;
	}

	/**
	 * Builds the stable fingerprint of a notice.
	 *
	 * Numbers are normalized so counters, dates and percentages inside a
	 * message do not create a "new" notice on every page load. If a plugin
	 * substantially rewords its notice, it counts as new by design.
	 *
	 * @param string $text      Plain-text content of the notice.
	 * @param string $source_id Source identifier.
	 * @return string 32-char hash.
	 */
	public static function fingerprint( $text, $source_id ) {
		$text = wp_strip_all_tags( (string) $text );
		$text = html_entity_decode( $text, ENT_QUOTES, 'UTF-8' );
		$text = preg_replace( '/\d+/', '0', $text );
		$text = preg_replace( '/\s+/u', ' ', trim( (string) $text ) );

		if ( function_exists( 'mb_strtolower' ) ) {
			$text = mb_strtolower( $text, 'UTF-8' );
		} else {
			$text = strtolower( $text );
		}

		return md5( $source_id . '|' . $text );
	}

	/**
	 * Returns the HTML elements allowed in stored notice previews.
	 *
	 * @return array
	 */
	public static function allowed_preview_html() {
		$link = array(
			'href'   => true,
			'title'  => true,
			'target' => true,
			'rel'    => true,
		);

		return array(
			'a'      => $link,
			'p'      => array( 'class' => true ),
			'div'    => array( 'class' => true ),
			'span'   => array( 'class' => true ),
			'strong' => array(),
			'b'      => array(),
			'em'     => array(),
			'i'      => array(),
			'br'     => array(),
			'code'   => array(),
			'ul'     => array( 'class' => true ),
			'ol'     => array( 'class' => true ),
			'li'     => array(),
		);
	}
}
