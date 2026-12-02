<?php
/**
 * Protection list for notices that must never be hidden.
 *
 * @package SparkElevateNoticeControl
 */

namespace SparkElevate\NoticeControl;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Decides whether a notice is protected from snoozing.
 *
 * Protected are all notices emitted by WordPress core (failed updates,
 * security warnings, maintenance mode and the like). Other plugins can
 * extend the list via the `sparkelevate_notice_control_is_protected` filter.
 */
class Protection {

	/**
	 * Whether a notice may not be hidden.
	 *
	 * @param array  $source    Source array from Source_Resolver.
	 * @param string $css_class The notice's class attribute.
	 * @param string $text      Plain-text content of the notice.
	 * @return bool
	 */
	public static function is_protected( array $source, $css_class, $text ) {
		$protected = 'core' === $source['type'] || 'unknown' === $source['type'];

		/**
		 * Filters whether a notice is protected from being hidden.
		 *
		 * @param bool   $protected Whether the notice is protected.
		 * @param array  $source    Source description (type, id, name).
		 * @param string $css_class Class attribute of the notice element.
		 * @param string $text      Plain-text content of the notice.
		 */
		return (bool) apply_filters( 'sparkelevate_notice_control_is_protected', $protected, $source, $css_class, $text );
	}
}
