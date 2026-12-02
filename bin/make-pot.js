/**
 * Generates languages/sparkelevate-notice-control.pot from the PHP and JS sources.
 *
 * Dev tooling only — not shipped with the plugin.
 * Usage: node bin/make-pot.js
 */
const fs = require( 'fs' );
const path = require( 'path' );
const { extractAll, poEscape } = require( './i18n-lib' );

const root = path.resolve( __dirname, '..' );
const entries = extractAll( root );

const lines = [
	'# Copyright (C) 2026 Damian Strohmaier',
	'# This file is distributed under the GPLv2 or later.',
	'msgid ""',
	'msgstr ""',
	'"Project-Id-Version: Notice Control 1.0.0\\n"',
	'"Report-Msgid-Bugs-To: https://wordpress.org/support/plugin/sparkelevate-notice-control\\n"',
	'"MIME-Version: 1.0\\n"',
	'"Content-Type: text/plain; charset=UTF-8\\n"',
	'"Content-Transfer-Encoding: 8bit\\n"',
	'"POT-Creation-Date: 2026-07-29T00:00:00+00:00\\n"',
	'"PO-Revision-Date: YEAR-MO-DA HO:MI+ZONE\\n"',
	'"X-Generator: sparkelevate-notice-control build tooling\\n"',
	'"X-Domain: sparkelevate-notice-control\\n"',
	'',
];

for ( const entry of entries ) {
	for ( const reference of entry.references ) {
		lines.push( `#: ${ reference }` );
	}

	lines.push( `msgid "${ poEscape( entry.msgid ) }"` );

	if ( entry.msgidPlural ) {
		lines.push( `msgid_plural "${ poEscape( entry.msgidPlural ) }"` );
		lines.push( 'msgstr[0] ""' );
		lines.push( 'msgstr[1] ""' );
	} else {
		lines.push( 'msgstr ""' );
	}

	lines.push( '' );
}

const target = path.join( root, 'languages', 'sparkelevate-notice-control.pot' );
fs.mkdirSync( path.dirname( target ), { recursive: true } );
fs.writeFileSync( target, lines.join( '\n' ), 'utf8' );

console.log( `Wrote ${ entries.length } strings to ${ target }` );
