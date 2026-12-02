/**
 * Generates the JED 1.x translation JSON files WordPress loads for
 * script translations (wp_set_script_translations).
 *
 * One file per bundle and locale, named
 * {domain}-{locale}-{md5 of the script path relative to the plugins
 * directory}.json — exactly what load_script_textdomain() looks up.
 *
 * Dev tooling only — not shipped with the plugin.
 * Usage: node bin/make-json.js
 */
const crypto = require( 'crypto' );
const fs = require( 'fs' );
const path = require( 'path' );
const { DOMAIN, extractAll, parsePo } = require( './i18n-lib' );

const root = path.resolve( __dirname, '..' );
const languagesDir = path.join( root, 'languages' );

// One entry per enqueued bundle.
//
// `relative` is the script path as WordPress computes it in
// _load_script_textdomain_from_src(): relative to the *plugin* directory,
// with "plugins/<slug>/" already stripped. Its md5 is part of the file
// name WordPress looks for.
//
// `handle` produces the alternative file name WordPress checks first —
// generating both keeps the lookup working even if the hashing details
// change again in a future release.
const BUNDLES = [
	{ relative: 'build/dashboard.js', handle: 'sparkelevate-notice-control-dashboard' },
	{ relative: 'build/notices.js', handle: 'sparkelevate-notice-control-notices' },
];

// Only strings that actually occur in JS sources need to ship in the
// JSON files.
const jsStrings = new Set(
	extractAll( root )
		.filter( ( entry ) => entry.js )
		.map( ( entry ) => entry.msgid )
);

for ( const file of fs.readdirSync( languagesDir ) ) {
	if ( ! file.endsWith( '.po' ) ) {
		continue;
	}

	const locale = file.replace( `${ DOMAIN }-`, '' ).replace( /\.po$/, '' );
	const entries = parsePo( fs.readFileSync( path.join( languagesDir, file ), 'utf8' ) ).filter(
		( entry ) => jsStrings.has( entry.msgid ) && entry.msgstr.some( ( value ) => value )
	);

	if ( 0 === entries.length ) {
		console.log( `Skipped ${ file } (no JS translations)` );
		continue;
	}

	const messages = {
		'': {
			domain: DOMAIN,
			lang: locale,
			'plural-forms': 'nplurals=2; plural=(n != 1);',
		},
	};

	for ( const entry of entries ) {
		messages[ entry.msgid ] = entry.msgstr;
	}

	const payload = JSON.stringify( {
		'translation-revision-date': '2026-07-29 00:00+0000',
		generator: 'sparkelevate-notice-control build tooling',
		domain: DOMAIN,
		locale_data: { [ DOMAIN ]: messages },
	} );

	for ( const bundle of BUNDLES ) {
		const hash = crypto.createHash( 'md5' ).update( bundle.relative ).digest( 'hex' );

		for ( const suffix of [ hash, bundle.handle ] ) {
			const target = path.join( languagesDir, `${ DOMAIN }-${ locale }-${ suffix }.json` );
			fs.writeFileSync( target, payload, 'utf8' );
			console.log( `Wrote ${ entries.length } strings to ${ target }` );
		}
	}
}
