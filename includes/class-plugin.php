<?php
/**
 * Plugin bootstrap.
 *
 * @package SparkElevateNoticeControl
 */

namespace SparkElevate\NoticeControl;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Wires all plugin services together and handles lifecycle events.
 */
final class Plugin {

	/**
	 * Option name that stores the installed plugin version, used for migrations.
	 */
	const VERSION_OPTION = 'sparkelevate_notice_control_version';

	/**
	 * Singleton instance.
	 *
	 * @var Plugin|null
	 */
	private static $instance = null;

	/**
	 * Shared snooze repository.
	 *
	 * @var Snooze_Repository
	 */
	private $repository;

	/**
	 * Shared settings service.
	 *
	 * @var Settings
	 */
	private $settings;

	/**
	 * Returns (and if necessary creates) the plugin instance.
	 *
	 * @return Plugin
	 */
	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}

		return self::$instance;
	}

	/**
	 * Runs on plugin activation: seeds options without autoload.
	 */
	public static function activate() {
		// The snooze list is only needed on admin requests, never autoload it.
		add_option( Snooze_Repository::OPTION, array(), '', false );
		update_option( self::VERSION_OPTION, SPARKELEVATE_NOTICE_CONTROL_VERSION, false );
	}

	/**
	 * Registers all services on their hooks.
	 */
	private function __construct() {
		$this->maybe_upgrade();

		$this->repository = new Snooze_Repository();
		$this->settings   = new Settings();

		( new I18n( $this->settings ) )->register();
		( new Rest_Controller( $this->repository, $this->settings ) )->register();

		if ( is_admin() ) {
			( new Notice_Interceptor( $this->repository ) )->register();
			( new Admin_Page( $this->repository, $this->settings ) )->register();
		}
	}

	/**
	 * Compares the stored version with the current one and runs migrations.
	 *
	 * The activation hook does not fire on plugin updates, so this check
	 * runs on every load and is cheap when nothing changed.
	 */
	private function maybe_upgrade() {
		$stored = get_option( self::VERSION_OPTION );

		if ( SPARKELEVATE_NOTICE_CONTROL_VERSION === $stored ) {
			return;
		}

		// No schema migrations exist yet; just record the new version.
		update_option( self::VERSION_OPTION, SPARKELEVATE_NOTICE_CONTROL_VERSION, false );
	}
}
