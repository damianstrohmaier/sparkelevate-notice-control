<?php
/**
 * Internationalization.
 *
 * @package SparkElevateNoticeControl
 */

namespace SparkElevate\NoticeControl;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Loads the bundled translations and applies the per-user language
 * override from the plugin settings.
 *
 * Translations are handled here rather than left to WordPress.org
 * language packs alone, for two reasons: the plugin ships translations
 * of its own so they work from the first install, and it offers a
 * per-user interface language that may differ from the site language —
 * something language packs cannot express.
 */
class I18n {

	/**
	 * Settings service.
	 *
	 * @var Settings
	 */
	private $settings;

	/**
	 * Constructor.
	 *
	 * @param Settings $settings Settings service.
	 */
	public function __construct( Settings $settings ) {
		$this->settings = $settings;
	}

	/**
	 * Cached language override for this request.
	 *
	 * False means "not resolved yet"; null means "no override".
	 *
	 * @var string|null|false
	 */
	private $override = false;

	/**
	 * Registers all i18n hooks.
	 */
	public function register() {
		// Priority 0 on init: the current user is set up just before init
		// fires, and nothing of this plugin translates earlier. Loading
		// before init would trigger a _doing_it_wrong notice since WP 6.7.
		add_action( 'init', array( $this, 'load_textdomain' ), 0 );

		add_filter( 'plugin_locale', array( $this, 'filter_plugin_locale' ), 10, 2 );
		add_filter( 'load_script_translation_file', array( $this, 'filter_script_translation_file' ), 10, 3 );

		// WordPress resolves every lookup in the one locale the request runs
		// in, so a user-chosen plugin language has no effect on PHP strings
		// even once the right file is loaded. These filters only touch this
		// plugin's own text domain and look the string up in the chosen
		// language explicitly.
		add_filter( 'gettext_sparkelevate-notice-control', array( $this, 'filter_gettext' ), 10, 2 );
		add_filter( 'gettext_with_context_sparkelevate-notice-control', array( $this, 'filter_gettext_with_context' ), 10, 3 );
		add_filter( 'ngettext_sparkelevate-notice-control', array( $this, 'filter_ngettext' ), 10, 4 );
		add_filter( 'ngettext_with_context_sparkelevate-notice-control', array( $this, 'filter_ngettext_with_context' ), 10, 5 );
	}

	/**
	 * Looks a string up in the user's chosen language.
	 *
	 * @param string $translation Translation WordPress resolved.
	 * @param string $text        Original string.
	 * @param string $context     Optional gettext context.
	 * @return string
	 */
	private function translate_in_override( $translation, $text, $context = '' ) {
		$controller = $this->translation_controller();

		if ( null === $controller ) {
			return $translation;
		}

		$result = $controller->translate( $text, $context, 'sparkelevate-notice-control', $this->language_override() );

		return false === $result ? $translation : $result;
	}

	/**
	 * Same for plurals.
	 *
	 * @param string $translation Translation WordPress resolved.
	 * @param string $single      Singular form.
	 * @param string $plural      Plural form.
	 * @param int    $number      Count deciding the form.
	 * @param string $context     Optional gettext context.
	 * @return string
	 */
	private function translate_plural_in_override( $translation, $single, $plural, $number, $context = '' ) {
		$controller = $this->translation_controller();

		if ( null === $controller ) {
			return $translation;
		}

		$result = $controller->translate_plural(
			array( $single, $plural ),
			(int) $number,
			$context,
			'sparkelevate-notice-control',
			$this->language_override()
		);

		return false === $result ? $translation : $result;
	}

	/**
	 * The translation controller, but only while a language override is
	 * active and the core class provides what is needed.
	 *
	 * @return \WP_Translation_Controller|null
	 */
	private function translation_controller() {
		if ( null === $this->language_override() || ! class_exists( '\WP_Translation_Controller' ) ) {
			return null;
		}

		$controller = \WP_Translation_Controller::get_instance();

		return method_exists( $controller, 'translate' ) && method_exists( $controller, 'translate_plural' )
			? $controller
			: null;
	}

	/**
	 * Filters a singular translation.
	 *
	 * @param string $translation Translation WordPress resolved.
	 * @param string $text        Original string.
	 * @return string
	 */
	public function filter_gettext( $translation, $text ) {
		return $this->translate_in_override( $translation, $text );
	}

	/**
	 * Filters a singular translation with context.
	 *
	 * @param string $translation Translation WordPress resolved.
	 * @param string $text        Original string.
	 * @param string $context     Gettext context.
	 * @return string
	 */
	public function filter_gettext_with_context( $translation, $text, $context ) {
		return $this->translate_in_override( $translation, $text, $context );
	}

	/**
	 * Filters a plural translation.
	 *
	 * @param string $translation Translation WordPress resolved.
	 * @param string $single      Singular form.
	 * @param string $plural      Plural form.
	 * @param int    $number      Count deciding the form.
	 * @return string
	 */
	public function filter_ngettext( $translation, $single, $plural, $number ) {
		return $this->translate_plural_in_override( $translation, $single, $plural, $number );
	}

	/**
	 * Filters a plural translation with context.
	 *
	 * @param string $translation Translation WordPress resolved.
	 * @param string $single      Singular form.
	 * @param string $plural      Plural form.
	 * @param int    $number      Count deciding the form.
	 * @param string $context     Gettext context.
	 * @return string
	 */
	public function filter_ngettext_with_context( $translation, $single, $plural, $number, $context ) {
		return $this->translate_plural_in_override( $translation, $single, $plural, $number, $context );
	}

	/**
	 * Loads the translations.
	 *
	 * Registering the directory covers the normal case: WordPress loads the
	 * translations just in time, using language packs when they exist.
	 *
	 * The per-user language needs more than that. Since WordPress 6.7 the
	 * just-in-time loader resolves the locale through determine_locale()
	 * alone — the `plugin_locale` filter never reaches it — so a chosen
	 * language would silently be ignored. For that case the file is loaded
	 * here explicitly.
	 */
	public function load_textdomain() {
		$this->register_translation_path();

		$override = $this->language_override();

		if ( null === $override ) {
			return;
		}

		// Anything loaded just in time before this point is for the site
		// locale and would win over what follows. Reloadable, so WordPress
		// may still load the domain itself later on.
		unload_textdomain( 'sparkelevate-notice-control', true );

		foreach ( $this->translation_files( $override ) as $file ) {
			if ( is_readable( $file ) && load_textdomain( 'sparkelevate-notice-control', $file, $override ) ) {
				return;
			}
		}

		// No translation for the requested language — English originals it
		// is. Blocking the just-in-time loader keeps the site language from
		// creeping back in, which is exactly what a user asking for English
		// on a non-English site expects.
		unload_textdomain( 'sparkelevate-notice-control', false );
	}

	/**
	 * Points WordPress at the translations bundled with the plugin.
	 *
	 * Since WordPress 6.7 this is the only thing load_plugin_textdomain()
	 * still does — it registers the directory and leaves the actual loading
	 * to the just-in-time mechanism. Talking to the registry directly does
	 * exactly the same, without the legacy wrapper that Plugin Check flags
	 * as discouraged.
	 *
	 * Without the registration the bundled .mo files would be ignored:
	 * WordPress only looks in wp-content/languages/plugins/ on its own,
	 * which is where language packs arrive later.
	 */
	private function register_translation_path() {
		$registry = isset( $GLOBALS['wp_textdomain_registry'] ) ? $GLOBALS['wp_textdomain_registry'] : null;

		if ( $registry instanceof \WP_Textdomain_Registry ) {
			$registry->set_custom_path( 'sparkelevate-notice-control', SPARKELEVATE_NOTICE_CONTROL_DIR . 'languages' );
		}
	}

	/**
	 * Candidate .mo files for a locale, language packs first.
	 *
	 * @param string $locale Locale to load.
	 * @return string[]
	 */
	private function translation_files( $locale ) {
		return array(
			WP_LANG_DIR . '/plugins/sparkelevate-notice-control-' . $locale . '.mo',
			SPARKELEVATE_NOTICE_CONTROL_DIR . 'languages/sparkelevate-notice-control-' . $locale . '.mo',
		);
	}

	/**
	 * Applies the per-user language override for this plugin's textdomain.
	 *
	 * @param string $locale Determined locale.
	 * @param string $domain Text domain.
	 * @return string
	 */
	public function filter_plugin_locale( $locale, $domain ) {
		if ( 'sparkelevate-notice-control' !== $domain ) {
			return $locale;
		}

		$override = $this->language_override();

		return null === $override ? $locale : $override;
	}

	/**
	 * Applies the language override to script translation files (.json).
	 *
	 * @param string|false $file   Path to the translation file.
	 * @param string       $handle Script handle.
	 * @param string       $domain Text domain.
	 * @return string|false
	 */
	public function filter_script_translation_file( $file, $handle = '', $domain = '' ) {
		if ( ! is_string( $file ) ) {
			return $file;
		}

		// Not every WordPress version passes the domain along, so the file
		// name decides as well: {domain}-{locale}-{hash}.json.
		$name = basename( $file );

		if ( 'sparkelevate-notice-control' !== $domain && 0 !== strpos( $name, 'sparkelevate-notice-control-' ) ) {
			return $file;
		}

		$override = $this->language_override();

		if ( null === $override ) {
			return $file;
		}

		// Only the locale segment is swapped. The remainder is either an md5
		// of the script path or the script handle, and both must survive.
		$replaced = preg_replace(
			'/^sparkelevate-notice-control-[A-Za-z]{2,3}(?:_[A-Za-z]+)*-(.+\.json)$/',
			'sparkelevate-notice-control-' . $override . '-$1',
			$name
		);

		if ( ! is_string( $replaced ) || $replaced === $name ) {
			return $file;
		}

		return dirname( $file ) . '/' . $replaced;
	}

	/**
	 * Returns the user's chosen locale, or null when set to automatic.
	 *
	 * "en_US" is treated as a real override so a user can force English on
	 * a German site: no en_US translation files exist, so the untranslated
	 * originals are used — which are English.
	 *
	 * @return string|null
	 */
	private function language_override() {
		if ( false !== $this->override ) {
			return $this->override;
		}

		if ( ! is_user_logged_in() ) {
			// Not cached: the user may still be resolved later in the request.
			return null;
		}

		$settings       = $this->settings->get_for_user( get_current_user_id() );
		$this->override = 'auto' === $settings['language'] ? null : $settings['language'];

		return $this->override;
	}
}
