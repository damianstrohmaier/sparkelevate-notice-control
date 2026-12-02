<?php
/**
 * Uninstall routine: removes every trace of the plugin.
 *
 * The plugin stores three things and nothing else — no custom tables, no
 * cron events, no post meta:
 *
 * - option `sparkelevate_notice_control_snoozes`  (per site) the hidden notices
 * - option `sparkelevate_notice_control_version`  (per site) for upgrade checks
 * - user meta `sparkelevate_notice_control_settings` (network wide) per-user settings
 *
 * Those are deleted by name. Everything carrying the plugin prefix is then
 * swept as well, so a leftover from an older or newer version cannot
 * survive an uninstall either.
 *
 * @package SparkElevateNoticeControl
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

/**
 * Removes the plugin's options from the current site.
 */
function sparkelevate_notice_control_uninstall_site() {
	global $wpdb;

	delete_option( 'sparkelevate_notice_control_snoozes' );
	delete_option( 'sparkelevate_notice_control_version' );

	$like = $wpdb->esc_like( 'sparkelevate_notice_control_' ) . '%';

	// Direct query: there is no API to list options by prefix. Uninstall
	// runs once, and every hit is removed through delete_option() below so
	// the caches stay in sync.
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
	$option_names = $wpdb->get_col(
		$wpdb->prepare( "SELECT option_name FROM {$wpdb->options} WHERE option_name LIKE %s", $like )
	);

	foreach ( (array) $option_names as $option_name ) {
		delete_option( $option_name );
	}

	// Transients are stored under their own prefixes, so the sweep above
	// would not have caught them.
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
	$transients = $wpdb->get_col(
		$wpdb->prepare(
			"SELECT option_name FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s",
			$wpdb->esc_like( '_transient_sparkelevate_notice_control_' ) . '%',
			$wpdb->esc_like( '_transient_timeout_sparkelevate_notice_control_' ) . '%'
		)
	);

	foreach ( (array) $transients as $transient ) {
		delete_transient( preg_replace( '/^_transient_(timeout_)?/', '', $transient ) );
	}
}

/**
 * Removes the plugin's user meta. The user meta table is shared across a
 * network, so this runs once rather than per site.
 */
function sparkelevate_notice_control_uninstall_user_meta() {
	global $wpdb;

	delete_metadata( 'user', 0, 'sparkelevate_notice_control_settings', '', true );

	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
	$meta_keys = $wpdb->get_col(
		$wpdb->prepare(
			"SELECT DISTINCT meta_key FROM {$wpdb->usermeta} WHERE meta_key LIKE %s",
			$wpdb->esc_like( 'sparkelevate_notice_control_' ) . '%'
		)
	);

	foreach ( (array) $meta_keys as $meta_key ) {
		delete_metadata( 'user', 0, $meta_key, '', true );
	}
}

if ( is_multisite() ) {
	// In batches: a network can hold a lot of sites, and loading them all
	// at once is exactly the kind of thing that dies mid-uninstall.
	$sparkelevate_notice_control_offset = 0;

	do {
		$sparkelevate_notice_control_site_ids = get_sites(
			array(
				'fields' => 'ids',
				'number' => 100,
				'offset' => $sparkelevate_notice_control_offset,
			)
		);

		foreach ( $sparkelevate_notice_control_site_ids as $sparkelevate_notice_control_site_id ) {
			switch_to_blog( $sparkelevate_notice_control_site_id );
			sparkelevate_notice_control_uninstall_site();
			restore_current_blog();
		}

		$sparkelevate_notice_control_offset += 100;
	} while ( count( $sparkelevate_notice_control_site_ids ) === 100 );
} else {
	sparkelevate_notice_control_uninstall_site();
}

sparkelevate_notice_control_uninstall_user_meta();
