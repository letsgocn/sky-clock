import { useEffect, useState } from "react";
import useLocalstorage from "./localstorage";
import {
    getNotificationPermission,
    notify,
    requestNotificationPermission
} from "../services/notification-service";

const permissionMessages = {
    default: "Notifications aren't allowed yet. Click the bell again and choose Allow.",
    denied: "Notifications are blocked. Allow them for this site in your browser settings, then click the bell again.",
    unsupported: "This browser can't show event notifications. Try Sky Clock on a computer."
};

function buildNotification(eventData, minutesToNextEvent) {
    const notification = {
        title: eventData.notification?.title ?? 'Sky Clock',
        body: eventData.notification?.body ?? `Event ${eventData.name} is about to begin!`,
        image: eventData.notification?.image
    };

    notification.body = notification.body?.replace('{t}', minutesToNextEvent);

    return notification;
}

export default function useNotification({ eventData, currentDate }) {
    const { date, hoursOffset, minutesOffset } = eventData.offsetData;

    const notificationKey = `${eventData.key}-lastNotification`;
    const subscriptionKey = `${eventData.key}-isSubscribed`;

    const [lastNotification, setLastNotification] = useLocalstorage(notificationKey, new Date().getTime());
    const [isSubscribed, setSubscription] = useLocalstorage(subscriptionKey, false);
    const [showPermissionMessage, setShowPermissionMessage] = useState(false);

    // A subscription only counts while the browser is allowed to show it
    const permission = getNotificationPermission();
    const isActive = isSubscribed && permission === 'granted';

    const minutesToNextEvent = hoursOffset * 60 + minutesOffset;
    const notificationWindow = eventData.notification?.minutes ?? 5;

    const shouldNotify = isActive
        && eventData.isToday(date)
        && minutesToNextEvent <= notificationWindow
        && lastNotification < currentDate.getTime()
        && lastNotification < (date.getTime() - (notificationWindow + 1) * 60000);

    useEffect(() => {
        if (!shouldNotify) return;

        notify(buildNotification(eventData, minutesToNextEvent));
        setLastNotification(currentDate.getTime());
    });

    const toggleNotificationSubscription = async () => {
        if (isActive) {
            setSubscription(false);
            return;
        }

        const newPermission = await requestNotificationPermission();
        const isGranted = newPermission === 'granted';

        setShowPermissionMessage(!isGranted);

        if (isGranted) {
            setSubscription(true);
            setLastNotification(currentDate.getTime());
        }
    }

    const permissionMessage = showPermissionMessage ? permissionMessages[permission] : undefined;

    return [isActive, toggleNotificationSubscription, permissionMessage];
}