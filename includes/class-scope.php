<?php
/**
 * Snooze scope helpers.
 *
 * @package SparkElevateNoticeControl
 */

namespace SparkElevate\NoticeControl;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * A scope describes for whom a snoozed notice is hidden.
 *
 * Shape: array( 'global' => bool, 'users' => int[], 'roles' => string[] ).
 * "Global" is exclusive and beats any individual selection; "myself" from
 * the UI is represented as the acting user's ID inside 'users'.
 */
class Scope {

	/**
	 * Returns an empty scope.
	 *
	 * @return array
	 */
	public static function none() {
		return array(
			'global' => false,
			'users'  => array(),
			'roles'  => array(),
		);
	}

	/**
	 * Returns a scope that only covers one user.
	 *
	 * @param int $user_id User ID.
	 * @return array
	 */
	public static function for_user( $user_id ) {
		$scope          = self::none();
		$scope['users'] = array( (int) $user_id );

		return $scope;
	}

	/**
	 * Returns the site-wide scope.
	 *
	 * @return array
	 */
	public static function site_wide() {
		$scope           = self::none();
		$scope['global'] = true;

		return $scope;
	}

	/**
	 * Sanitizes raw scope input: casts types, drops unknown roles and
	 * non-existing users, caps list sizes.
	 *
	 * @param array $raw Raw scope array.
	 * @return array
	 */
	public static function sanitize( $raw ) {
		$scope = self::none();

		if ( ! is_array( $raw ) ) {
			return $scope;
		}

		$scope['global'] = ! empty( $raw['global'] );

		if ( $scope['global'] ) {
			// Global is exclusive; individual selections are intentionally
			// dropped so stored data always matches what is in effect.
			return $scope;
		}

		if ( isset( $raw['roles'] ) && is_array( $raw['roles'] ) ) {
			$known = array_keys( wp_roles()->roles );

			foreach ( array_slice( $raw['roles'], 0, 50 ) as $role ) {
				$role = sanitize_key( (string) $role );

				if ( in_array( $role, $known, true ) && ! in_array( $role, $scope['roles'], true ) ) {
					$scope['roles'][] = $role;
				}
			}
		}

		if ( isset( $raw['users'] ) && is_array( $raw['users'] ) ) {
			foreach ( array_slice( $raw['users'], 0, 200 ) as $user_id ) {
				$user_id = absint( $user_id );

				if ( $user_id && ! in_array( $user_id, $scope['users'], true ) && false !== get_userdata( $user_id ) ) {
					$scope['users'][] = $user_id;
				}
			}
		}

		return $scope;
	}

	/**
	 * Whether the scope hides the notice for the given user.
	 *
	 * @param array    $scope Scope array.
	 * @param \WP_User $user  User object.
	 * @return bool
	 */
	public static function applies_to( array $scope, \WP_User $user ) {
		if ( ! empty( $scope['global'] ) ) {
			return true;
		}

		if ( in_array( (int) $user->ID, array_map( 'intval', (array) $scope['users'] ), true ) ) {
			return true;
		}

		return (bool) array_intersect( (array) $scope['roles'], (array) $user->roles );
	}

	/**
	 * Whether the scope covers nobody at all.
	 *
	 * @param array $scope Scope array.
	 * @return bool
	 */
	public static function is_empty( array $scope ) {
		return empty( $scope['global'] ) && empty( $scope['users'] ) && empty( $scope['roles'] );
	}

	/**
	 * Whether the scope covers exactly one user and nothing else.
	 *
	 * @param array $scope   Scope array.
	 * @param int   $user_id User ID.
	 * @return bool
	 */
	public static function is_self_only( array $scope, $user_id ) {
		return empty( $scope['global'] )
			&& empty( $scope['roles'] )
			&& array( (int) $user_id ) === array_map( 'intval', (array) $scope['users'] );
	}
}
