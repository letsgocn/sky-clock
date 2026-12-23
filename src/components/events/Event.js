import Time from "../time/Time";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBell } from '@fortawesome/free-solid-svg-icons';

import "./Event.css";
import useNotification from "../../hooks/useNotification";


export default function Event({ eventData, currentDate, isCollapsed }) {
    const [isSubscribed, toggleNotificationSubscription, permissionMessage] = useNotification({ eventData, currentDate });
    const { day, hour, minute, hoursOffset, minutesOffset } = eventData.offsetData;

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    const nextDay = Math.floor(hour / 24) + (day - 1);

    function TimeDayDisplay() {
        return (
            hoursOffset > 24 ?
                days[nextDay] :
                <Time day={day} hour={hour} minute={minute}></Time>
        );
    }

    // Collapsed events stay mounted so their notifications keep working
    if (isCollapsed) return null;

    return (<>
        <tr className="event">
            <td className="notification">
                <FontAwesomeIcon
                    className="bell"
                    data-active={isSubscribed}
                    icon={faBell}
                    onClick={toggleNotificationSubscription} />
            </td>
            <td>{eventData.name}</td>
            <td>{eventData.hasEventToday ? TimeDayDisplay() : 'No event today'}</td>
            <td>{eventData.hasEventToday ? `${hoursOffset}h ${minutesOffset}m` : ''}</td>
        </tr>
        {permissionMessage && (
            <tr className="event-message">
                <td colSpan="4" role="status">{permissionMessage}</td>
            </tr>
        )}
    </>);
}
