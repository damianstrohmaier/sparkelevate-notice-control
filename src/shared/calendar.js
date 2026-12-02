/**
 * Calendar for choosing a free end date, with a month/year jump level.
 */
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { IconChevronDown, IconChevronLeft, IconChevronRight } from './icons';
import { IconButton } from './components';
import { getLocale, monthGrid, monthNames, sameDay, stripTime, weekdayNames } from './dates';

/**
 * Second level of the calendar: jump straight to month and year.
 * Without it, hiding a notice for a year would take twelve clicks.
 *
 * @param {Object}   props          Props.
 * @param {Date}     props.month    Currently shown month.
 * @param {Date}     props.today    Today at midnight.
 * @param {Function} props.onSelect Month select handler.
 */
function MonthJump( { month, today, onSelect } ) {
	const [ year, setYear ] = useState( month.getFullYear() );
	const months = monthNames();

	return (
		<div className="nc-anim-fade-in">
			<div className="nc-flex nc-items-center nc-justify-between nc-px-1">
				<IconButton
					icon={ IconChevronLeft }
					title={ __( 'Previous year', 'sparkelevate-notice-control' ) }
					disabled={ year <= today.getFullYear() }
					onClick={ () => setYear( ( current ) => current - 1 ) }
				/>
				<span className="nc-text-[13px] nc-font-semibold nc-tabular-nums nc-tracking-tight nc-text-ink">{ year }</span>
				<IconButton
					icon={ IconChevronRight }
					title={ __( 'Next year', 'sparkelevate-notice-control' ) }
					onClick={ () => setYear( ( current ) => current + 1 ) }
				/>
			</div>

			<div className="nc-mt-2 nc-grid nc-grid-cols-3 nc-gap-1">
				{ months.map( ( name, index ) => {
					const locked = year === today.getFullYear() && index < today.getMonth();
					const active = year === month.getFullYear() && index === month.getMonth();

					return (
						<button
							key={ name }
							type="button"
							disabled={ locked }
							aria-label={ `${ name } ${ year }` }
							onClick={ () => onSelect( new Date( year, index, 1 ) ) }
							/* Background only in the branches — see the day grid below. */
							className={ `nc-rounded-md nc-border-0 nc-py-3 nc-text-[12.5px] nc-font-medium nc-transition focus:nc-outline-none focus-visible:nc-ring-2 focus-visible:nc-ring-kobalt ${
								active
									? 'nc-bg-kobalt nc-text-white'
									: locked
										? 'nc-cursor-not-allowed nc-bg-transparent nc-text-zinc-300'
										: 'nc-cursor-pointer nc-bg-transparent nc-text-ink hover:nc-bg-kobaltSoft hover:nc-text-kobalt'
							}` }
						>
							{ name.slice( 0, 3 ) }
						</button>
					);
				} ) }
			</div>
		</div>
	);
}

/**
 * The calendar. Only future days are selectable — today itself would be
 * a snooze of zero days.
 *
 * @param {Object}   props          Props.
 * @param {Date}     props.value    Currently selected date or null.
 * @param {Function} props.onSelect Date select handler.
 * @param {boolean}  props.embedded Whether the calendar sits inside an
 *                                  already framed container.
 */
export function Calendar( { value, onSelect, embedded } ) {
	const today = stripTime( new Date() );
	const [ month, setMonth ] = useState( () => {
		const base = value || today;

		return new Date( base.getFullYear(), base.getMonth(), 1 );
	} );
	const [ jump, setJump ] = useState( false );
	// Remembers the paging direction so the grid flies in from the right side.
	const [ direction, setDirection ] = useState( 1 );

	const months = monthNames();
	const weekdays = weekdayNames();

	const changeMonth = ( next, dir ) => {
		setDirection( dir );
		setMonth( next );
	};
	const page = ( offset ) =>
		changeMonth( new Date( month.getFullYear(), month.getMonth() + offset, 1 ), offset );
	// Past months are unreachable — there is nothing to select there.
	const canGoBack = month > new Date( today.getFullYear(), today.getMonth(), 1 );

	return (
		<div
			className={
				embedded
					? 'nc-px-1.5 nc-pb-0.5'
					: 'nc-rounded-xl nc-border nc-border-solid nc-border-line nc-bg-white nc-p-3 nc-shadow-[0_1px_2px_rgba(17,24,39,0.04)]'
			}
		>
			<div className="nc-flex nc-items-center nc-justify-between">
				<IconButton
					icon={ IconChevronLeft }
					title={ __( 'Previous month', 'sparkelevate-notice-control' ) }
					disabled={ jump || ! canGoBack }
					onClick={ () => page( -1 ) }
				/>
				<button
					type="button"
					aria-expanded={ jump }
					onClick={ () => setJump( ( current ) => ! current ) }
					className="nc-flex nc-cursor-pointer nc-items-center nc-gap-1 nc-rounded-md nc-border-0 nc-bg-transparent nc-px-2 nc-py-1 nc-text-[13px] nc-font-semibold nc-tracking-tight nc-text-ink nc-transition hover:nc-bg-kobaltSoft hover:nc-text-kobalt focus:nc-outline-none focus-visible:nc-ring-2 focus-visible:nc-ring-kobalt"
				>
					{ months[ month.getMonth() ] } { month.getFullYear() }
					<IconChevronDown
						size={ 14 }
						className={ `nc-text-zinc-400 nc-transition-transform ${ jump ? 'nc-rotate-180' : '' }` }
					/>
				</button>
				<IconButton
					icon={ IconChevronRight }
					title={ __( 'Next month', 'sparkelevate-notice-control' ) }
					disabled={ jump }
					onClick={ () => page( 1 ) }
				/>
			</div>

			{ /* Fixed minimum height so switching between the day and month
			     grids never makes the calendar jump. */ }
			<div className="nc-mt-2 nc-min-h-[248px]">
				{ jump ? (
					<MonthJump
						month={ month }
						today={ today }
						onSelect={ ( selected ) => {
							changeMonth( selected, selected > month ? 1 : -1 );
							setJump( false );
						} }
					/>
				) : (
					<>
						<div className="nc-grid nc-grid-cols-7">
							{ weekdays.map( ( day ) => (
								<span
									key={ day }
									className="nc-pb-1 nc-text-center nc-text-[10.5px] nc-font-semibold nc-uppercase nc-tracking-[0.06em] nc-text-zinc-400"
								>
									{ day }
								</span>
							) ) }
						</div>

						{ /* The key forces a rebuild — only then the animation replays. */ }
						<div
							key={ month.getTime() }
							className={ `nc-grid nc-grid-cols-7 nc-gap-y-0.5 ${
								direction > 0 ? 'nc-anim-month-next' : 'nc-anim-month-prev'
							}` }
						>
							{ monthGrid( month ).map( ( day ) => {
								const locked = day <= today;
								const inMonth = day.getMonth() === month.getMonth();
								const selected = value && sameDay( day, value );
								const isToday = sameDay( day, today );

								return (
									<div key={ day.toISOString() } className="nc-flex nc-justify-center">
										<button
											type="button"
											disabled={ locked }
											aria-pressed={ !! selected }
											aria-label={ day.toLocaleDateString( getLocale(), {
												weekday: 'long',
												day: 'numeric',
												month: 'long',
												year: 'numeric',
											} ) }
											onClick={ () => onSelect( day ) }
											/* The background must not appear in the shared part
											   of the class list: two background utilities are
											   equally specific, so the one Tailwind happens to
											   emit last would win and the selected day would
											   lose its colour. */
											className={ `nc-relative nc-flex nc-h-9 nc-w-9 nc-items-center nc-justify-center nc-rounded-full nc-border-0 nc-text-[12.5px] nc-tabular-nums nc-transition focus:nc-outline-none focus-visible:nc-ring-2 focus-visible:nc-ring-kobalt ${
												selected
													? 'nc-bg-kobalt nc-font-semibold nc-text-white nc-shadow-[0_2px_8px_rgba(0,71,171,0.4)]'
													: locked
														? 'nc-cursor-not-allowed nc-bg-transparent nc-text-zinc-300'
														: `nc-cursor-pointer nc-bg-transparent ${
															inMonth ? 'nc-text-ink' : 'nc-text-zinc-400'
														} hover:nc-bg-kobaltSoft hover:nc-text-kobalt`
											}` }
										>
											{ day.getDate() }
											{ /* Today gets a dot instead of a second ring color —
											     otherwise the marker competes with the selection. */ }
											{ isToday && (
												<span
													className={ `nc-absolute nc-bottom-1 nc-h-1 nc-w-1 nc-rounded-full ${
														selected ? 'nc-bg-white' : 'nc-bg-kobalt'
													}` }
												/>
											) }
										</button>
									</div>
								);
							} ) }
						</div>
					</>
				) }
			</div>
		</div>
	);
}
