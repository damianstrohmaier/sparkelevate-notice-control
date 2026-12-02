<?php
/**
 * Per-user plugin settings.
 *
 * @package SparkElevateNoticeControl
 */

namespace SparkElevate\NoticeControl;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Reads and writes the per-user settings (language, global default).
 *
 * Settings live in user meta because they apply to the user's own account,
 * mirroring the settings dialog which states "applies to your account".
 */
class Settings {

	/**
	 * User meta key holding the settings array.
	 */
	const META_KEY = 'sparkelevate_notice_control_settings';

	/**
	 * Returns the locales a user can pick for the interface.
	 *
	 * Built from the translations actually present on the site rather than
	 * from a fixed list: WordPress.org generates and delivers them through
	 * translate.wordpress.org, so which languages exist depends on the
	 * installation. Offering a language with no translation behind it would
	 * be a dead entry in the dropdown.
	 *
	 * "auto" follows the WordPress language, "en_US" is the untranslated
	 * original and therefore always available.
	 *
	 * @return string[]
	 */
	public function available_languages() {
		$locales = array( 'auto', 'en_US' );

		$directories = array(
			WP_LANG_DIR . '/plugins',
			SPARKELEVATE_NOTICE_CONTROL_DIR . 'languages',
		);

		foreach ( $directories as $directory ) {
			foreach ( (array) glob( $directory . '/sparkelevate-notice-control-*.mo' ) as $file ) {
				$locale = substr( basename( $file, '.mo' ), strlen( 'sparkelevate-notice-control-' ) );

				if ( '' !== $locale && ! in_array( $locale, $locales, true ) ) {
					$locales[] = $locale;
				}
			}
		}

		sort( $locales );

		// "auto" always leads the list, the rest stays alphabetical.
		return array_merge( array( 'auto' ), array_diff( $locales, array( 'auto' ) ) );
	}

	/**
	 * Returns the default settings.
	 *
	 * @return array
	 */
	public function defaults() {
		return array(
			'language'       => 'auto',
			// Off by default on purpose: otherwise notices would silently
			// disappear for other users of the site.
			'global_default' => false,
		);
	}

	/**
	 * Returns the sanitized settings for a user.
	 *
	 * @param int $user_id User ID.
	 * @return array
	 */
	public function get_for_user( $user_id ) {
		$stored = get_user_meta( $user_id, self::META_KEY, true );

		if ( ! is_array( $stored ) ) {
			$stored = array();
		}

		return $this->sanitize( array_merge( $this->defaults(), $stored ), $user_id );
	}

	/**
	 * Updates settings for a user.
	 *
	 * @param int   $user_id User ID.
	 * @param array $settings Raw settings input.
	 * @return array The sanitized, stored settings.
	 */
	public function update_for_user( $user_id, array $settings ) {
		$clean = $this->sanitize( array_merge( $this->get_for_user( $user_id ), $settings ), $user_id );

		update_user_meta( $user_id, self::META_KEY, $clean );

		return $clean;
	}

	/**
	 * Whether new snoozes should apply site-wide for this user.
	 *
	 * Only administrators may enable this, so the flag is ignored for
	 * everybody else even if it ended up in their meta somehow.
	 *
	 * @param int $user_id User ID.
	 * @return bool
	 */
	public function global_default_enabled( $user_id ) {
		$settings = $this->get_for_user( $user_id );

		return $settings['global_default'] && user_can( $user_id, 'manage_options' );
	}

	/**
	 * Sanitizes a settings array.
	 *
	 * @param array $settings Raw settings.
	 * @param int   $user_id  Owning user, needed for the capability check.
	 * @return array
	 */
	private function sanitize( array $settings, $user_id ) {
		$language = isset( $settings['language'] ) ? sanitize_text_field( (string) $settings['language'] ) : 'auto';

		if ( ! in_array( $language, $this->available_languages(), true ) ) {
			$language = 'auto';
		}

		return array(
			'language'       => $language,
			'global_default' => ! empty( $settings['global_default'] ) && user_can( $user_id, 'manage_options' ),
		);
	}
}
