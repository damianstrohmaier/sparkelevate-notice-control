<?php
/**
 * Plugin Name:       SparkElevate Notice Control – Snooze and Hide Admin Notices
 * Plugin URI:        https://wordpress.org/plugins/sparkelevate-notice-control/
 * Description:       Keep your WordPress admin area clean and distraction-free. Smartly hide and manage admin notices for yourself, specific roles, or the entire site.
 * Version:           1.0.1
 * Requires at least: 6.6
 * Requires PHP:      7.4
 * Author:            SparkElevate
 * Author URI:        https://sparkelevatelabs.com
 * License:           GPLv2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       sparkelevate-notice-control
 *
 * @package SparkElevateNoticeControl
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'SPARKELEVATE_NOTICE_CONTROL_VERSION', '1.0.1' );
define( 'SPARKELEVATE_NOTICE_CONTROL_FILE', __FILE__ );
define( 'SPARKELEVATE_NOTICE_CONTROL_DIR', plugin_dir_path( __FILE__ ) );
define( 'SPARKELEVATE_NOTICE_CONTROL_URL', plugin_dir_url( __FILE__ ) );

/**
 * Autoload classes from the plugin namespace.
 *
 * Maps SparkElevate\NoticeControl\Foo_Bar to includes/class-foo-bar.php.
 */
spl_autoload_register(
	static function ( $class_name ) {
		$prefix = 'SparkElevate\\NoticeControl\\';

		if ( 0 !== strpos( $class_name, $prefix ) ) {
			return;
		}

		$relative = substr( $class_name, strlen( $prefix ) );
		$file     = SPARKELEVATE_NOTICE_CONTROL_DIR . 'includes/class-' . str_replace( '_', '-', strtolower( $relative ) ) . '.php';

		if ( is_readable( $file ) ) {
			require $file;
		}
	}
);

register_activation_hook( __FILE__, array( 'SparkElevate\\NoticeControl\\Plugin', 'activate' ) );

add_action( 'plugins_loaded', array( 'SparkElevate\\NoticeControl\\Plugin', 'instance' ) );
