/**
 * Date helpers.
 *
 * The plugin internally counts in whole days; the calendar is just a
 * second way to enter the same number. All calculations run on local
 * midnight, day differences via UTC midnight so DST cannot shift them.
 */

/**
 * Returns the locale to format dates in.
 *
 * The plugin interface can run in a different language than the rest of
 * the admin, so its own locale wins; the document language is only the
 * fallback.
 *
 * @return {string|undefined} BCP-47 language tag.
 */
export function getLocale() {
	const data = window.sparkElevateNoticeControlDashboard || window.sparkElevateNoticeControlNotices;
	const lang = ( data && data.locale ) || document.documentElement.lang;

	return lang ? lang.replace( '_', '-' ) : undefined;
}

/**
 * Returns a copy of the date at local midnight.
 *
 * @param {Date} date Input date.
 * @return {Date} Date at 00:00 local time.
 */
export function stripTime( date ) {
	const copy = new Date( date );
	copy.setHours( 0, 0, 0, 0 );

	return copy;
}

/**
 * Whether two dates fall on the same calendar day.
 *
 * @param {Date} a First date.
 * @param {Date} b Second date.
 * @return {boolean} True when both dates share the day.
 */
export function sameDay( a, b ) {
	return (
		a.getFullYear() === b.getFullYear() &&
		a.getMonth() === b.getMonth() &&
		a.getDate() === b.getDate()
	);
}

/**
 * Whole days from today until the given date (over UTC midnight,
 * otherwise DST shifts the result).
 *
 * @param {Date} date Target date.
 * @return {number} Number of days.
 */
export function daysUntil( date ) {
	const a = stripTime( new Date() );
	const b = stripTime( date );

	return Math.round(
		( Date.UTC( b.getFullYear(), b.getMonth(), b.getDate() ) -
			Date.UTC( a.getFullYear(), a.getMonth(), a.getDate() ) ) /
			86400000
	);
}

/**
 * The date N days from today, at local midnight.
 *
 * @param {number} days Number of days.
 * @return {Date} Resulting date.
 */
export function dateIn( days ) {
	const date = stripTime( new Date() );
	date.setDate( date.getDate() + days );

	return date;
}

/**
 * Formats a date as a short numeric date in the admin locale.
 *
 * @param {Date} date Date to format.
 * @return {string} Formatted date.
 */
export function formatDate( date ) {
	return new Intl.DateTimeFormat( getLocale(), {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
	} ).format( date );
}

/**
 * Formats the date N days from today.
 *
 * @param {number} days Number of days.
 * @return {string} Formatted date.
 */
export function formatDateIn( days ) {
	return formatDate( dateIn( days ) );
}

/**
 * Localized month names, January first.
 *
 * @return {string[]} Twelve month names.
 */
export function monthNames() {
	const format = new Intl.DateTimeFormat( getLocale(), { month: 'long' } );

	return Array.from( { length: 12 }, ( _, i ) =>
		format.format( new Date( 2024, i, 1 ) )
	);
}

/**
 * Localized short weekday names, Monday first.
 *
 * @return {string[]} Seven weekday names.
 */
export function weekdayNames() {
	const format = new Intl.DateTimeFormat( getLocale(), { weekday: 'short' } );

	// 2024-01-01 was a Monday.
	return Array.from( { length: 7 }, ( _, i ) =>
		format.format( new Date( 2024, 0, 1 + i ) )
	);
}

/**
 * A 6-week grid (42 days) covering the given month, starting on Monday.
 * Always six full weeks so the calendar height never jumps.
 *
 * @param {Date} monthStart First day of the month.
 * @return {Date[]} 42 consecutive days.
 */
export function monthGrid( monthStart ) {
	const begin = new Date( monthStart );
	begin.setDate( 1 - ( ( monthStart.getDay() + 6 ) % 7 ) );

	return Array.from( { length: 42 }, ( _, i ) => {
		const day = new Date( begin );
		day.setDate( begin.getDate() + i );

		return day;
	} );
}
