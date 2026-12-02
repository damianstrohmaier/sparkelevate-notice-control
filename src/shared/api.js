/**
 * Thin wrappers around the plugin's REST routes.
 *
 * @wordpress/api-fetch sends the wp_rest nonce automatically for
 * cookie-authenticated requests in the admin.
 */
import apiFetch from '@wordpress/api-fetch';
import { addQueryArgs } from '@wordpress/url';

const BASE = '/sparkelevate-notice-control/v1';

/**
 * Fetches all entries visible to the current user.
 *
 * @return {Promise<Array>} Prepared entries.
 */
export function listSnoozes() {
	return apiFetch( { path: `${ BASE }/snoozes` } );
}

/**
 * Creates a snooze entry.
 *
 * @param {Object} payload Entry payload.
 * @return {Promise<Object>} The prepared entry.
 */
export function createSnooze( payload ) {
	return apiFetch( { path: `${ BASE }/snoozes`, method: 'POST', data: payload } );
}

/**
 * Updates duration and/or scope of an entry.
 *
 * @param {string} id      Entry ID.
 * @param {Object} payload Fields to update.
 * @return {Promise<Object>} The updated, prepared entry.
 */
export function updateSnooze( id, payload ) {
	return apiFetch( { path: `${ BASE }/snoozes/${ id }`, method: 'PUT', data: payload } );
}

/**
 * Restores (un-snoozes) one entry.
 *
 * @param {string} id Entry ID.
 * @return {Promise<Object>} Result.
 */
export function restoreSnooze( id ) {
	return apiFetch( { path: `${ BASE }/snoozes/${ id }`, method: 'DELETE' } );
}

/**
 * Restores all entries visible to the current user.
 *
 * @return {Promise<Object>} Result with the restored count.
 */
export function restoreAll() {
	return apiFetch( { path: `${ BASE }/snoozes`, method: 'DELETE' } );
}

/**
 * Searches users by name, role or email.
 *
 * @param {string} search Search term.
 * @return {Promise<Array>} Matching users.
 */
export function searchUsers( search ) {
	return apiFetch( { path: addQueryArgs( `${ BASE }/users`, { search } ) } );
}

/**
 * Saves the current user's settings.
 *
 * @param {Object} settings Settings payload.
 * @return {Promise<Object>} Stored settings.
 */
export function saveSettings( settings ) {
	return apiFetch( { path: `${ BASE }/settings`, method: 'PUT', data: settings } );
}
