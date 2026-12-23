// Android browsers expose Notification but throw when it is constructed from a page
const isAndroid = /Android/i.test(navigator.userAgent);

export function getNotificationPermission() {
    if (isAndroid || typeof Notification !== 'function') return 'unsupported';
    return Notification.permission;
}

export function requestNotificationPermission() {
    const permission = getNotificationPermission();
    if (permission !== 'default') return Promise.resolve(permission);

    return new Promise((resolve) => {
        // Older Safari versions only support the callback form
        Notification.requestPermission(resolve)?.then(resolve);
    });
}

export function notify(notificationData) {
    if (getNotificationPermission() !== 'granted') return;

    try {
        const notification = new Notification(notificationData.title, notificationData);

        // Notifications do something weird to mobile chrome. This will clear the notification so the user can interact again
        setTimeout(() => notification.close(), 30000);
    } catch (error) {
        console.warn('Unable to show notification', error);
    }
}
