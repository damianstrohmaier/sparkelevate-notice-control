<?php
/**
 * REST API endpoints.
 *
 * @package SparkElevateNoticeControl
 */

namespace SparkElevate\NoticeControl;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers the sparkelevate-notice-control/v1 REST namespace.
 *
 * All routes require an authenticated user; cookie authentication sends
 * the wp_rest nonce automatically via @wordpress/api-fetch, and each
 * route additionally checks the acting user's capabilities.
 */
class Rest_Controller {

	/**
	 * REST namespace.
	 */
	const REST_NAMESPACE = 'sparkelevate-notice-control/v1';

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
	 * Hooks route registration.
	 */
	public function register() {
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	/**
	 * Registers all routes.
	 */
	public function register_routes() {
		register_rest_route(
			self::REST_NAMESPACE,
			'/snoozes',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'list_snoozes' ),
					'permission_callback' => array( $this, 'can_use_plugin' ),
				),
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'create_snooze' ),
					'permission_callback' => array( $this, 'can_use_plugin' ),
					'args'                => array(
						'html'      => array(
							'type'     => 'string',
							'required' => true,
							// Sanitized with wp_kses() in the callback; a generic
							// sanitize_callback would strip the markup needed for previews.
							'validate_callback' => array( $this, 'validate_html' ),
						),
						'source'    => array(
							'type'              => 'string',
							'required'          => true,
							'sanitize_callback' => 'sanitize_text_field',
						),
						'name'      => array(
							'type'              => 'string',
							'required'          => true,
							'sanitize_callback' => 'sanitize_text_field',
						),
						'css_class' => array(
							'type'              => 'string',
							'default'           => '',
							'sanitize_callback' => 'sanitize_text_field',
						),
						'days'      => array(
							'default'           => null,
							'validate_callback' => array( $this, 'validate_days' ),
						),
						// Optional absolute expiry and scope, used by the undo
						// feature to reinstate a restored entry unchanged.
						'expires_at' => array(
							'default'           => false,
							'validate_callback' => array( $this, 'validate_expires_at' ),
						),
						'scope'     => array(
							'type'    => 'object',
							'default' => null,
						),
					),
				),
				array(
					'methods'             => \WP_REST_Server::DELETABLE,
					'callback'            => array( $this, 'restore_all' ),
					'permission_callback' => array( $this, 'can_use_plugin' ),
				),
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/snoozes/(?P<id>[a-f0-9]{32})',
			array(
				array(
					'methods'             => 'PUT',
					'callback'            => array( $this, 'update_snooze' ),
					'permission_callback' => array( $this, 'can_manage_entry' ),
					'args'                => array(
						'days'  => array(
							'default'           => false,
							'validate_callback' => array( $this, 'validate_days_or_absent' ),
						),
						'scope' => array(
							'type'    => 'object',
							'default' => null,
						),
					),
				),
				array(
					'methods'             => \WP_REST_Server::DELETABLE,
					'callback'            => array( $this, 'restore_snooze' ),
					'permission_callback' => array( $this, 'can_manage_entry' ),
				),
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/users',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $this, 'search_users' ),
				'permission_callback' => array( $this, 'can_list_users' ),
				'args'                => array(
					'search' => array(
						'type'              => 'string',
						'required'          => true,
						'sanitize_callback' => 'sanitize_text_field',
						'validate_callback' => static function ( $value ) {
							return is_string( $value ) && strlen( $value ) <= 100;
						},
					),
				),
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/settings',
			array(
				'methods'             => 'PUT',
				'callback'            => array( $this, 'update_settings' ),
				'permission_callback' => array( $this, 'can_use_plugin' ),
				'args'                => array(
					'language'       => array(
						'type'              => 'string',
						'default'           => null,
						'sanitize_callback' => 'sanitize_text_field',
					),
					'global_default' => array(
						'type'    => 'boolean',
						'default' => null,
					),
				),
			)
		);
	}

	/* ---------------------------------------------------------------- */
	/* Permission callbacks                                              */
	/* ---------------------------------------------------------------- */

	/**
	 * Any logged-in user who can reach the admin may snooze notices
	 * for themselves.
	 *
	 * @return bool
	 */
	public function can_use_plugin() {
		return current_user_can( 'read' );
	}

	/**
	 * Administrators manage all entries, other users only their own.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return bool|\WP_Error
	 */
	public function can_manage_entry( \WP_REST_Request $request ) {
		if ( ! current_user_can( 'read' ) ) {
			return false;
		}

		$entry = $this->repository->get( $request['id'] );

		if ( null === $entry ) {
			return new \WP_Error(
				'sparkelevate_notice_control_not_found',
				__( 'This snoozed notice no longer exists.', 'sparkelevate-notice-control' ),
				array( 'status' => 404 )
			);
		}

		return current_user_can( 'manage_options' ) || get_current_user_id() === (int) $entry['created_by'];
	}

	/**
	 * User search is limited to users who may list users.
	 *
	 * @return bool
	 */
	public function can_list_users() {
		return current_user_can( 'list_users' );
	}

	/* ---------------------------------------------------------------- */
	/* Validation                                                        */
	/* ---------------------------------------------------------------- */

	/**
	 * Validates the notice HTML payload.
	 *
	 * @param mixed $value Raw value.
	 * @return bool
	 */
	public function validate_html( $value ) {
		return is_string( $value ) && '' !== trim( $value ) && strlen( $value ) <= 20000;
	}

	/**
	 * Validates a duration: null (permanent) or 1–3650 days.
	 *
	 * @param mixed $value Raw value.
	 * @return bool
	 */
	public function validate_days( $value ) {
		if ( null === $value ) {
			return true;
		}

		return is_numeric( $value ) && (int) $value >= 1 && (int) $value <= 3650;
	}

	/**
	 * Like validate_days(), but `false` marks "not provided" on updates.
	 *
	 * @param mixed $value Raw value.
	 * @return bool
	 */
	public function validate_days_or_absent( $value ) {
		return false === $value || $this->validate_days( $value );
	}

	/**
	 * Validates an absolute expiry: `false` = not provided, null = permanent,
	 * otherwise a future timestamp within ten years.
	 *
	 * @param mixed $value Raw value.
	 * @return bool
	 */
	public function validate_expires_at( $value ) {
		if ( false === $value || null === $value ) {
			return true;
		}

		return is_numeric( $value ) && (int) $value > time() && (int) $value < time() + 10 * YEAR_IN_SECONDS;
	}

	/* ---------------------------------------------------------------- */
	/* Route callbacks                                                   */
	/* ---------------------------------------------------------------- */

	/**
	 * Lists the entries visible to the current user.
	 *
	 * @return \WP_REST_Response
	 */
	public function list_snoozes() {
		return rest_ensure_response( $this->prepare_entries( $this->repository->visible_to_user( get_current_user_id() ) ) );
	}

	/**
	 * Creates a snooze from a notice shown in the admin.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function create_snooze( \WP_REST_Request $request ) {
		$source = (string) $request['source'];

		if ( 'wordpress-core' === $source || 'unknown' === $source ) {
			return new \WP_Error(
				'sparkelevate_notice_control_protected',
				__( 'This notice is protected and cannot be hidden.', 'sparkelevate-notice-control' ),
				array( 'status' => 403 )
			);
		}

		$raw_html = (string) $request['html'];
		$text     = wp_strip_all_tags( $raw_html );
		$user_id  = get_current_user_id();

		// The fingerprint is recomputed server-side from the submitted markup
		// so the stored ID always matches what the interceptor will compute.
		$id = Notice_Interceptor::fingerprint( $text, $source );

		$scope = $this->settings->global_default_enabled( $user_id )
			? Scope::site_wide()
			: Scope::for_user( $user_id );

		if ( null !== $request['scope'] ) {
			$requested = Scope::sanitize( (array) $request['scope'] );

			if ( Scope::is_empty( $requested ) ) {
				return new \WP_Error(
					'sparkelevate_notice_control_empty_scope',
					__( 'Please select at least one user or role.', 'sparkelevate-notice-control' ),
					array( 'status' => 400 )
				);
			}

			if ( ! current_user_can( 'manage_options' ) && ! Scope::is_self_only( $requested, $user_id ) ) {
				return new \WP_Error(
					'sparkelevate_notice_control_scope_forbidden',
					__( 'Only administrators may hide notices for other users.', 'sparkelevate-notice-control' ),
					array( 'status' => 403 )
				);
			}

			$scope = $requested;
		}

		$entry = array(
			'id'         => $id,
			'name'       => (string) $request['name'],
			'source'     => $source,
			'css_class'  => (string) $request['css_class'],
			'excerpt'    => $this->make_excerpt( $text ),
			'html'       => wp_kses( $raw_html, Notice_Interceptor::allowed_preview_html() ),
			'created'    => time(),
			'created_by' => $user_id,
			// The originally chosen duration is kept so the edit dialog can
			// highlight the matching preset later.
			'days'       => null === $request['days'] ? null : (int) $request['days'],
			'expires'    => false !== $request['expires_at']
				? ( null === $request['expires_at'] ? null : (int) $request['expires_at'] )
				: $this->expires_from_days( $request['days'] ),
			'scope'      => $scope,
		);

		if ( ! $this->repository->save( $entry ) ) {
			return new \WP_Error(
				'sparkelevate_notice_control_storage_full',
				__( 'The list of snoozed notices is full. Please restore some notices first.', 'sparkelevate-notice-control' ),
				array( 'status' => 400 )
			);
		}

		return rest_ensure_response( $this->prepare_entry( $entry ) );
	}

	/**
	 * Updates duration and/or scope of an entry.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function update_snooze( \WP_REST_Request $request ) {
		$entry = $this->repository->get( $request['id'] );

		if ( null === $entry ) {
			return new \WP_Error(
				'sparkelevate_notice_control_not_found',
				__( 'This snoozed notice no longer exists.', 'sparkelevate-notice-control' ),
				array( 'status' => 404 )
			);
		}

		if ( false !== $request['days'] ) {
			$entry['days']    = null === $request['days'] ? null : (int) $request['days'];
			$entry['expires'] = $this->expires_from_days( $request['days'] );
		}

		if ( null !== $request['scope'] ) {
			$scope = Scope::sanitize( (array) $request['scope'] );

			if ( Scope::is_empty( $scope ) ) {
				return new \WP_Error(
					'sparkelevate_notice_control_empty_scope',
					__( 'Please select at least one user or role.', 'sparkelevate-notice-control' ),
					array( 'status' => 400 )
				);
			}

			// Widening the scope beyond the own account changes what other
			// people see and is therefore reserved for administrators.
			if ( ! current_user_can( 'manage_options' ) && ! Scope::is_self_only( $scope, get_current_user_id() ) ) {
				return new \WP_Error(
					'sparkelevate_notice_control_scope_forbidden',
					__( 'Only administrators may hide notices for other users.', 'sparkelevate-notice-control' ),
					array( 'status' => 403 )
				);
			}

			$entry['scope'] = $scope;
		}

		$this->repository->save( $entry );

		return rest_ensure_response( $this->prepare_entry( $entry ) );
	}

	/**
	 * Restores (un-snoozes) one entry.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response
	 */
	public function restore_snooze( \WP_REST_Request $request ) {
		$this->repository->delete( $request['id'] );

		return rest_ensure_response( array( 'restored' => true ) );
	}

	/**
	 * Restores all entries visible to the current user.
	 *
	 * @return \WP_REST_Response
	 */
	public function restore_all() {
		$visible = $this->repository->visible_to_user( get_current_user_id() );
		$count   = $this->repository->delete_many( array_keys( $visible ) );

		return rest_ensure_response( array( 'restored' => $count ) );
	}

	/**
	 * Searches users by name, login or email.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response
	 */
	public function search_users( \WP_REST_Request $request ) {
		// One row more than needed: the acting user is skipped below (they
		// have their own "Myself" block in the UI).
		$query = new \WP_User_Query(
			array(
				'search'         => '*' . $request['search'] . '*',
				'search_columns' => array( 'user_login', 'user_email', 'user_nicename', 'display_name' ),
				'number'         => 7,
				'orderby'        => 'display_name',
				'fields'         => 'all',
				'count_total'    => false,
			)
		);

		$results = array();

		foreach ( $query->get_results() as $user ) {
			if ( get_current_user_id() === (int) $user->ID ) {
				continue;
			}

			if ( count( $results ) >= 6 ) {
				break;
			}

			$results[] = array(
				'id'    => (int) $user->ID,
				'name'  => $user->display_name,
				'role'  => $this->role_label( $user ),
				'email' => $user->user_email,
			);
		}

		return rest_ensure_response( $results );
	}

	/**
	 * Updates the current user's settings.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response
	 */
	public function update_settings( \WP_REST_Request $request ) {
		$changes = array();

		if ( null !== $request['language'] ) {
			$changes['language'] = $request['language'];
		}

		if ( null !== $request['global_default'] ) {
			$changes['global_default'] = (bool) $request['global_default'];
		}

		$settings = $this->settings->update_for_user( get_current_user_id(), $changes );

		return rest_ensure_response(
			array(
				'language'      => $settings['language'],
				'globalDefault' => $settings['global_default'],
			)
		);
	}

	/* ---------------------------------------------------------------- */
	/* Helpers                                                           */
	/* ---------------------------------------------------------------- */

	/**
	 * Converts a duration in days to an absolute expiry timestamp at
	 * local midnight, so "7 days" always means a calendar date.
	 *
	 * @param mixed $days Number of days or null for permanent.
	 * @return int|null
	 */
	private function expires_from_days( $days ) {
		if ( null === $days ) {
			return null;
		}

		$days  = max( 1, min( 3650, (int) $days ) );
		$today = new \DateTimeImmutable( 'today', wp_timezone() );

		return $today->add( new \DateInterval( 'P' . $days . 'D' ) )->getTimestamp();
	}

	/**
	 * Builds a plain-text excerpt from notice text.
	 *
	 * @param string $text Full text.
	 * @return string
	 */
	private function make_excerpt( $text ) {
		$text = preg_replace( '/\s+/u', ' ', trim( (string) $text ) );

		if ( function_exists( 'mb_substr' ) && function_exists( 'mb_strlen' ) ) {
			return mb_strlen( $text, 'UTF-8' ) > 220 ? mb_substr( $text, 0, 220, 'UTF-8' ) . '…' : $text;
		}

		return strlen( $text ) > 220 ? substr( $text, 0, 220 ) . '…' : $text;
	}

	/**
	 * Prepares many entries for the client.
	 *
	 * @param array $entries Entries keyed by ID.
	 * @return array
	 */
	public function prepare_entries( array $entries ) {
		return array_values( array_map( array( $this, 'prepare_entry' ), $entries ) );
	}

	/**
	 * Converts a stored entry into the camelCase shape the JS app uses.
	 *
	 * @param array $entry Stored entry.
	 * @return array
	 */
	public function prepare_entry( array $entry ) {
		$users = array();

		foreach ( (array) $entry['scope']['users'] as $user_id ) {
			$user = get_userdata( $user_id );

			if ( $user instanceof \WP_User ) {
				$users[] = array(
					'id'   => (int) $user_id,
					'name' => $user->display_name,
				);
			}
		}

		$expires = isset( $entry['expires'] ) ? $entry['expires'] : null;

		return array(
			'id'          => $entry['id'],
			'name'        => $entry['name'],
			'source'      => $entry['source'],
			'cssClass'    => $entry['css_class'],
			'excerpt'     => $entry['excerpt'],
			'html'        => $entry['html'],
			'days'        => isset( $entry['days'] ) ? $entry['days'] : null,
			'created'     => (int) $entry['created'],
			'createdAgo'  => human_time_diff( (int) $entry['created'] ),
			'createdBy'   => (int) $entry['created_by'],
			'expires'     => null === $expires ? null : (int) $expires,
			'expiresDate' => null === $expires ? null : wp_date( 'Y-m-d', (int) $expires ),
			'restDays'    => null === $expires ? null : $this->remaining_days( (int) $expires ),
			'scope'       => array(
				'global' => ! empty( $entry['scope']['global'] ),
				'roles'  => array_values( (array) $entry['scope']['roles'] ),
				'users'  => $users,
			),
		);
	}

	/**
	 * Days between today and the expiry date, both in site timezone.
	 *
	 * @param int $expires Expiry timestamp.
	 * @return int
	 */
	private function remaining_days( $expires ) {
		$timezone = wp_timezone();
		$today    = new \DateTimeImmutable( 'today', $timezone );
		$target   = ( new \DateTimeImmutable( '@' . $expires ) )->setTimezone( $timezone )->setTime( 0, 0 );

		return max( 0, (int) $today->diff( $target )->format( '%r%a' ) );
	}

	/**
	 * Translated label of a user's primary role.
	 *
	 * @param \WP_User $user User.
	 * @return string
	 */
	private function role_label( \WP_User $user ) {
		$roles = wp_roles()->roles;
		$slug  = reset( $user->roles );

		if ( $slug && isset( $roles[ $slug ] ) ) {
			return translate_user_role( $roles[ $slug ]['name'] );
		}

		return '';
	}
}
