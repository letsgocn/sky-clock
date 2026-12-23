import { act, fireEvent, render, screen } from '@testing-library/react';

// Geyser erupts at five past every even hour, Sky time: 08:05 UTC here
const threeMinutesBefore = new Date('2026-12-23T08:02:00Z');
const later = (seconds) => new Date(threeMinutesBefore.getTime() + seconds * 1000);

function mockNotification(permission, answer = permission) {
    const mock = jest.fn(() => ({ close: jest.fn() }));
    mock.permission = permission;
    mock.requestPermission = jest.fn(() => {
        mock.permission = answer;
        return Promise.resolve(answer);
    });
    global.Notification = mock;
    return mock;
}

function subscribeToGeyser() {
    localStorage.setItem('geyser-isSubscribed', 'true');
    localStorage.setItem('geyser-lastNotification', '1');
}

function loadEvents() {
    return require('./Events').default;
}

const getBell = (name) => screen.getByText(name).closest('tr').querySelector('.bell');

async function clickBell(name) {
    await act(async () => { fireEvent.click(getBell(name)); });
}

beforeEach(() => {
    localStorage.clear();
    jest.useFakeTimers().setSystemTime(threeMinutesBefore);
});

afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    delete global.Notification;
});

test('notifies once per event', () => {
    const notification = mockNotification('granted');
    subscribeToGeyser();
    const Events = loadEvents();

    const { rerender } = render(<Events currentDate={threeMinutesBefore} />);
    rerender(<Events currentDate={later(1)} />);
    rerender(<Events currentDate={later(61)} />);

    expect(notification).toHaveBeenCalledTimes(1);
    expect(notification.mock.calls[0][1].body).toBe('Geyser erupts in 3 minutes!');
});

test('notifies while the group is collapsed', () => {
    const notification = mockNotification('granted');
    subscribeToGeyser();
    localStorage.setItem('collapsedGroups', '["Wax"]');
    const Events = loadEvents();

    render(<Events currentDate={threeMinutesBefore} />);

    expect(screen.queryByText('Geyser')).toBeNull();
    expect(notification).toHaveBeenCalledTimes(1);
});

test.each([
    ['Wednesday', '2026-12-23T08:57:00Z', 0],
    ['Friday', '2026-12-25T08:57:00Z', 1]
])('Dreams Skater on %s', (_, time, expectedCount) => {
    const now = new Date(time);
    jest.setSystemTime(now);
    const notification = mockNotification('granted');
    localStorage.setItem('dreamsSkater-isSubscribed', 'true');
    localStorage.setItem('dreamsSkater-lastNotification', '1');
    const Events = loadEvents();

    render(<Events currentDate={now} />);

    expect(notification).toHaveBeenCalledTimes(expectedCount);
});

test('asks for permission only when a bell is clicked', async () => {
    const notification = mockNotification('default', 'granted');
    const Events = loadEvents();

    render(<Events currentDate={threeMinutesBefore} />);
    expect(notification.requestPermission).not.toHaveBeenCalled();

    await clickBell('Geyser');
    expect(notification.requestPermission).toHaveBeenCalledTimes(1);
    expect(getBell('Geyser')).toHaveAttribute('data-active', 'true');

    await clickBell('Geyser');
    expect(getBell('Geyser')).toHaveAttribute('data-active', 'false');
});

test('explains blocked notifications and leaves the bell off', async () => {
    mockNotification('denied');
    const Events = loadEvents();

    render(<Events currentDate={threeMinutesBefore} />);
    await clickBell('Geyser');

    expect(screen.getByRole('status')).toHaveTextContent('Notifications are blocked.');
    expect(getBell('Geyser')).toHaveAttribute('data-active', 'false');
});

test('explains missing support on Android without constructing a notification', async () => {
    const notification = mockNotification('granted');
    jest.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 16) Chrome/140');
    let service;
    jest.isolateModules(() => { service = require('../../services/notification-service'); });

    expect(service.getNotificationPermission()).toBe('unsupported');
    service.notify({ title: 'Sky Clock' });
    expect(notification).not.toHaveBeenCalled();
});

test('survives a browser that refuses to show the notification', () => {
    const notification = mockNotification('granted');
    notification.mockImplementation(() => { throw new TypeError('Illegal constructor'); });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    subscribeToGeyser();
    const Events = loadEvents();

    render(<Events currentDate={threeMinutesBefore} />);

    expect(screen.getByText('Geyser')).toBeInTheDocument();
    expect(warn).toHaveBeenCalled();
});
