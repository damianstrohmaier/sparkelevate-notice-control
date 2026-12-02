/**
 * Extends the default @wordpress/scripts config with two entry points:
 * the dashboard app and the lightweight notice controls.
 */
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );

module.exports = {
	...defaultConfig,
	entry: {
		dashboard: './src/dashboard/index.js',
		notices: './src/notices/index.js',
	},
};
