<?php
/**
 * Admin page and asset loading.
 *
 * @package SparkElevateNoticeControl
 */

namespace SparkElevate\NoticeControl;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers the dashboard page under Settings → Notice Control and
 * enqueues the two script bundles: the dashboard app (only on the own
 * page) and the lightweight notice controls (on every admin screen,
 * because notices appear everywhere).
 */
class Admin_Page {

	/**
	 * Hook suffix of the settings page, set during admin_menu.
	 *
	 * @var string
	 */
	private $hook_suffix = '';

	/**
	 * Snooze repository.
	 *
	 * @var Snooze_Repository
	 */
	private $repository;

	/**
	 * Settings service.
	 *
	 * @var Settings
	 */
	private $settings;

	/**
	 * Constructor.
	 *
	 * @param Snooze_Repository $repository Snooze repository.
	 * @param Settings          $settings   Settings service.
	 */
	public function __construct( Snooze_Repository $repository, Settings $settings ) {
		$this->repository = $repository;
		$this->settings   = $settings;
	}

	/**
	 * Registers hooks.
	 */
	public function register() {
		add_action( 'admin_menu', array( $this, 'register_menu' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_assets' ) );
		add_filter( 'admin_body_class', array( $this, 'filter_body_class' ) );
		add_filter(
			'plugin_action_links_' . plugin_basename( SPARKELEVATE_NOTICE_CONTROL_FILE ),
			array( $this, 'filter_action_links' )
		);
	}

	/**
	 * Adds a settings link to the plugin's row on the Plugins screen.
	 *
	 * @param string[] $links Existing action links.
	 * @return string[]
	 */
	public function filter_action_links( $links ) {
		array_unshift(
			$links,
			sprintf(
				'<a href="%s">%s</a>',
				esc_url( admin_url( 'options-general.php?page=sparkelevate-notice-control' ) ),
				esc_html__( 'Settings', 'sparkelevate-notice-control' )
			)
		);

		return $links;
	}

	/**
	 * Marks the plugin's own screen so its stylesheet can address it.
	 *
	 * @param string $classes Space separated class list.
	 * @return string
	 */
	public function filter_body_class( $classes ) {
		if ( ! $this->is_own_screen() ) {
			return $classes;
		}

		return trim( $classes . ' sparkelevate-notice-control-screen' );
	}

	/**
	 * Whether the current screen is the plugin's own page.
	 *
	 * @return bool
	 */
	private function is_own_screen() {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;

		return null !== $screen && $this->hook_suffix === $screen->id;
	}

	/**
	 * Adds the page under Settings.
	 *
	 * Capability 'read': every user can manage their own snoozes; what
	 * they see and may change is limited server-side (REST) and in the UI.
	 */
	public function register_menu() {
		$this->hook_suffix = add_options_page(
			__( 'Notice Control', 'sparkelevate-notice-control' ),
			__( 'Notice Control', 'sparkelevate-notice-control' ),
			'read',
			'sparkelevate-notice-control',
			array( $this, 'render_page' )
		);
	}

	/**
	 * Renders the React mount point.
	 */
	public function render_page() {
		// Deliberately not the usual "wrap" class: its admin rules restyle
		// headings and paragraphs inside the app. The stylesheet reproduces
		// the spacing that "wrap" would have provided.
		echo '<div class="sparkelevate-notice-control-wrap"><div id="sparkelevate-notice-control-root"></div></div>';
	}

	/**
	 * Enqueues the bundles.
	 *
	 * @param string $hook_suffix Current admin page hook suffix.
	 */
	public function enqueue_assets( $hook_suffix ) {
		$this->enqueue_bundle( 'notices' );

		if ( $hook_suffix === $this->hook_suffix ) {
			$this->enqueue_bundle( 'dashboard' );
		}
	}

	/**
	 * Enqueues one built bundle with its generated dependency file.
	 *
	 * @param string $name Bundle name ('dashboard' or 'notices').
	 */
	private function enqueue_bundle( $name ) {
		$asset_file = SPARKELEVATE_NOTICE_CONTROL_DIR . 'build/' . $name . '.asset.php';

		if ( ! file_exists( $asset_file ) ) {
			return;
		}

		$asset  = require $asset_file;
		$handle = 'sparkelevate-notice-control-' . $name;

		wp_enqueue_script(
			$handle,
			SPARKELEVATE_NOTICE_CONTROL_URL . 'build/' . $name . '.js',
			$asset['dependencies'],
			$asset['version'],
			true
		);

		wp_set_script_translations( $handle, 'sparkelevate-notice-control', SPARKELEVATE_NOTICE_CONTROL_DIR . 'languages' );

		// Each bundle gets its own global so the two inline scripts can
		// never overwrite each other's boot data.
		$global = 'dashboard' === $name ? 'sparkElevateNoticeControlDashboard' : 'sparkElevateNoticeControlNotices';

		wp_add_inline_script(
			$handle,
			'window.' . $global . ' = ' . wp_json_encode( $this->bootstrap_data( 'dashboard' === $name ) ) . ';',
			'before'
		);

		$style_file = SPARKELEVATE_NOTICE_CONTROL_DIR . 'build/style-' . $name . '.css';

		if ( file_exists( $style_file ) ) {
			wp_enqueue_style(
				$handle,
				SPARKELEVATE_NOTICE_CONTROL_URL . 'build/style-' . $name . '.css',
				array(),
				$asset['version']
			);
			wp_style_add_data( $handle, 'rtl', 'replace' );
		}
	}

	/**
	 * Data both bundles need at boot.
	 *
	 * @param bool $with_entries Whether to include the snooze list.
	 * @return array
	 */
	private function bootstrap_data( $with_entries ) {
		$user_id  = get_current_user_id();
		$user     = wp_get_current_user();
		$settings = $this->settings->get_for_user( $user_id );
		$is_admin = current_user_can( 'manage_options' );

		// Dates and month names in the interface must follow the language the
		// interface is shown in, not the language of the surrounding admin.
		$locale = 'auto' === $settings['language'] ? determine_locale() : $settings['language'];

		$data = array(
			'version'     => SPARKELEVATE_NOTICE_CONTROL_VERSION,
			'locale'      => str_replace( '_', '-', $locale ),
			'settingsUrl' => admin_url( 'options-general.php?page=sparkelevate-notice-control' ),
			'settings'    => array(
				'language'      => $settings['language'],
				'globalDefault' => $settings['global_default'] && $is_admin,
			),
			'currentUser' => array(
				'id'      => $user_id,
				'name'    => $user->display_name,
				'isAdmin' => $is_admin,
				'canListUsers' => current_user_can( 'list_users' ),
			),
			'languages'   => $this->settings->available_languages(),
		);

		if ( $with_entries ) {
			$roles = array();

			foreach ( wp_roles()->roles as $slug => $role ) {
				$roles[] = array(
					'id'   => $slug,
					'name' => translate_user_role( $role['name'] ),
				);
			}

			$rest_controller  = new Rest_Controller( $this->repository, $this->settings );
			$data['entries']  = $rest_controller->prepare_entries( $this->repository->visible_to_user( $user_id ) );
			$data['roles']    = $roles;
			$data['userRole'] = $this->current_user_role_label( $user );
		}

		return $data;
	}

	/**
	 * Translated label of the current user's primary role.
	 *
	 * @param \WP_User $user User.
	 * @return string
	 */
	private function current_user_role_label( \WP_User $user ) {
		$roles = wp_roles()->roles;
		$slug  = reset( $user->roles );

		if ( $slug && isset( $roles[ $slug ] ) ) {
			return translate_user_role( $roles[ $slug ]['name'] );
		}

		return '';
	}
}
