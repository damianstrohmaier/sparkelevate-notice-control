<?php
/**
 * Determines where a notice callback comes from.
 *
 * @package SparkElevateNoticeControl
 */

namespace SparkElevate\NoticeControl;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Resolves a hook callback to its origin: a plugin, a theme, WordPress
 * core, or unknown. Used to label snoozed notices and to protect core
 * notices from being hidden.
 */
class Source_Resolver {

	/**
	 * Cache of file path => source array.
	 *
	 * @var array
	 */
	private static $cache = array();

	/**
	 * Resolves a callback to a source description.
	 *
	 * @param callable|mixed $callback The hook callback.
	 * @return array {
	 *   @type string $type 'plugin' | 'theme' | 'core' | 'unknown'.
	 *   @type string $id   Stable identifier, e.g. plugin basename.
	 *   @type string $name Human-readable name.
	 * }
	 */
	public static function resolve( $callback ) {
		$file = self::callback_file( $callback );

		if ( '' === $file ) {
			return self::unknown();
		}

		if ( isset( self::$cache[ $file ] ) ) {
			return self::$cache[ $file ];
		}

		$source               = self::classify( $file );
		self::$cache[ $file ] = $source;

		return $source;
	}

	/**
	 * Returns the file a callback is defined in, or '' if undeterminable.
	 *
	 * @param callable|mixed $callback The hook callback.
	 * @return string
	 */
	private static function callback_file( $callback ) {
		try {
			if ( $callback instanceof \Closure ) {
				$reflection = new \ReflectionFunction( $callback );
			} elseif ( is_string( $callback ) && function_exists( $callback ) ) {
				$reflection = new \ReflectionFunction( $callback );
			} elseif ( is_string( $callback ) && false !== strpos( $callback, '::' ) ) {
				$reflection = new \ReflectionMethod( $callback );
			} elseif ( is_array( $callback ) && 2 === count( $callback ) ) {
				$reflection = new \ReflectionMethod( $callback[0], $callback[1] );
			} elseif ( is_object( $callback ) && method_exists( $callback, '__invoke' ) ) {
				$reflection = new \ReflectionMethod( $callback, '__invoke' );
			} else {
				return '';
			}

			return (string) $reflection->getFileName();
		} catch ( \ReflectionException $e ) {
			return '';
		}
	}

	/**
	 * Maps a file path to plugin / theme / core.
	 *
	 * @param string $file Absolute file path.
	 * @return array
	 */
	private static function classify( $file ) {
		$file = wp_normalize_path( $file );

		$plugin_dir    = wp_normalize_path( WP_PLUGIN_DIR );
		$mu_plugin_dir = wp_normalize_path( WPMU_PLUGIN_DIR );
		$theme_root    = wp_normalize_path( get_theme_root() );
		$abspath       = wp_normalize_path( ABSPATH );

		if ( 0 === strpos( $file, $plugin_dir . '/' ) ) {
			return self::plugin_source( substr( $file, strlen( $plugin_dir ) + 1 ) );
		}

		if ( 0 === strpos( $file, $mu_plugin_dir . '/' ) ) {
			$basename = substr( $file, strlen( $mu_plugin_dir ) + 1 );

			return array(
				'type' => 'plugin',
				'id'   => 'mu-plugin/' . strtok( $basename, '/' ),
				'name' => strtok( $basename, '/' ),
			);
		}

		if ( 0 === strpos( $file, $theme_root . '/' ) ) {
			$slug  = strtok( substr( $file, strlen( $theme_root ) + 1 ), '/' );
			$theme = wp_get_theme( $slug );

			return array(
				'type' => 'theme',
				'id'   => 'theme/' . $slug,
				'name' => $theme->exists() ? $theme->get( 'Name' ) : $slug,
			);
		}

		if ( 0 === strpos( $file, $abspath . 'wp-admin/' ) || 0 === strpos( $file, $abspath . 'wp-includes/' ) ) {
			return array(
				'type' => 'core',
				'id'   => 'wordpress-core',
				'name' => 'WordPress',
			);
		}

		return self::unknown();
	}

	/**
	 * Builds the source array for a file inside the plugins directory.
	 *
	 * @param string $relative Path relative to WP_PLUGIN_DIR.
	 * @return array
	 */
	private static function plugin_source( $relative ) {
		$parts = explode( '/', $relative );
		$slug  = $parts[0];

		if ( ! function_exists( 'get_plugins' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}

		// get_plugins() is cached by WordPress after the first call.
		foreach ( get_plugins() as $basename => $data ) {
			if ( $slug === strtok( $basename, '/' ) ) {
				return array(
					'type' => 'plugin',
					'id'   => $basename,
					'name' => ! empty( $data['Name'] ) ? $data['Name'] : $slug,
				);
			}
		}

		return array(
			'type' => 'plugin',
			'id'   => $relative,
			'name' => $slug,
		);
	}

	/**
	 * The fallback source.
	 *
	 * @return array
	 */
	private static function unknown() {
		return array(
			'type' => 'unknown',
			'id'   => 'unknown',
			'name' => __( 'Unknown source', 'sparkelevate-notice-control' ),
		);
	}
}
