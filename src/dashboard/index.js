/**
 * Entry point for the dashboard under Settings → Notice Control.
 */
import domReady from '@wordpress/dom-ready';
import { createRoot } from '@wordpress/element';
import { App } from './app';
import './style.scss';

domReady( () => {
	const root = document.getElementById( 'sparkelevate-notice-control-root' );
	const data = window.sparkElevateNoticeControlDashboard;

	if ( root && data ) {
		createRoot( root ).render( <App data={ data } /> );
	}
} );
