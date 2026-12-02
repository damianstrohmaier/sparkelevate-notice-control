/**
 * Compiles every languages/*.po file into the binary .mo format.
 *
 * Dev tooling only — not shipped with the plugin.
 * Usage: node bin/make-mo.js
 */
const fs = require( 'fs' );
const path = require( 'path' );
const { parsePo } = require( './i18n-lib' );

const root = path.resolve( __dirname, '..' );
const languagesDir = path.join( root, 'languages' );

/**
 * Builds the .mo binary for a list of PO entries.
 *
 * @param {Array}  entries    Translated entries.
 * @param {string} headersRaw Raw header block (msgid "" translation).
 * @return {Buffer} MO file content.
 */
function buildMo( entries, headersRaw ) {
	// The header entry (empty msgid) must be included and sorted first.
	const items = [
		{ id: '', str: headersRaw },
		...entries
			.filter( ( entry ) => entry.msgstr.some( ( value ) => value && '' !== value ) )
			.map( ( entry ) => ( {
				id: entry.msgidPlural ? `${ entry.msgid }\u0000${ entry.msgidPlural }` : entry.msgid,
				str: entry.msgstr.join( '\u0000' ),
			} ) ),
	].sort( ( a, b ) => ( a.id < b.id ? -1 : a.id > b.id ? 1 : 0 ) );

	const count = items.length;
	const originals = items.map( ( item ) => Buffer.from( item.id, 'utf8' ) );
	const translations = items.map( ( item ) => Buffer.from( item.str, 'utf8' ) );

	const headerSize = 28;
	const tableSize = count * 8;
	let offset = headerSize + 2 * tableSize;

	const header = Buffer.alloc( headerSize );
	header.writeUInt32LE( 0x950412de, 0 ); // Magic number.
	header.writeUInt32LE( 0, 4 ); // Format revision.
	header.writeUInt32LE( count, 8 );
	header.writeUInt32LE( headerSize, 12 ); // Originals table offset.
	header.writeUInt32LE( headerSize + tableSize, 16 ); // Translations table offset.
	header.writeUInt32LE( 0, 20 ); // Hash table size.
	header.writeUInt32LE( headerSize + 2 * tableSize, 24 ); // Hash table offset.

	const originalsTable = Buffer.alloc( tableSize );
	const translationsTable = Buffer.alloc( tableSize );
	const blobs = [];

	originals.forEach( ( buffer, index ) => {
		originalsTable.writeUInt32LE( buffer.length, index * 8 );
		originalsTable.writeUInt32LE( offset, index * 8 + 4 );
		blobs.push( buffer, Buffer.from( [ 0 ] ) );
		offset += buffer.length + 1;
	} );

	translations.forEach( ( buffer, index ) => {
		translationsTable.writeUInt32LE( buffer.length, index * 8 );
		translationsTable.writeUInt32LE( offset, index * 8 + 4 );
		blobs.push( buffer, Buffer.from( [ 0 ] ) );
		offset += buffer.length + 1;
	} );

	return Buffer.concat( [ header, originalsTable, translationsTable, ...blobs ] );
}

/**
 * Extracts the raw header translation (msgid "") from a PO file.
 *
 * @param {string} content PO file content.
 * @return {string} Header block.
 */
function extractHeaders( content ) {
	const match = content.match( /msgid ""\s*\nmsgstr ""\s*\n((?:"[^\n]*"\s*\n)+)/ );

	if ( ! match ) {
		return '';
	}

	return match[ 1 ]
		.trim()
		.split( /\n/ )
		.map( ( line ) =>
			line
				.trim()
				.replace( /^"|"$/g, '' )
				.replace( /\\n/g, '\n' )
				.replace( /\\"/g, '"' )
		)
		.join( '' );
}

for ( const file of fs.readdirSync( languagesDir ) ) {
	if ( ! file.endsWith( '.po' ) ) {
		continue;
	}

	const content = fs.readFileSync( path.join( languagesDir, file ), 'utf8' );
	const entries = parsePo( content );
	const translated = entries.filter( ( entry ) => entry.msgstr.some( ( value ) => value ) );

	// Placeholder files without translations get no .mo.
	if ( 0 === translated.length ) {
		console.log( `Skipped ${ file } (no translations)` );
		continue;
	}

	const mo = buildMo( entries, extractHeaders( content ) );
	const target = path.join( languagesDir, file.replace( /\.po$/, '.mo' ) );
	fs.writeFileSync( target, mo );
	console.log( `Wrote ${ translated.length } translations to ${ target }` );
}
