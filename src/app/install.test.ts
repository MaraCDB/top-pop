import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInstaller, type InstallNews, type Installer } from './install';

describe('createInstaller', () => {
  let installer: Installer;
  let news: InstallNews[];

  beforeEach(() => {
    installer = createInstaller();
    const heard: InstallNews[] = [];
    installer.on((item) => heard.push(item));
    news = heard;
  });

  function sendOffer(prompt: () => Promise<unknown> = async () => {}, userChoice: Promise<unknown> = Promise.resolve({ outcome: 'accepted' })) {
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: vi.fn(prompt), userChoice });
    window.dispatchEvent(event);
    return event;
  }

  it('has nothing to offer, and does nothing, until the browser speaks', async () => {
    expect(installer.isReady).toBe(false);
    await expect(installer.install()).resolves.toBeUndefined();
    expect(news).toEqual([]);
  });

  it('keeps the offer in place of the bar of the browser, and tells it', () => {
    expect(sendOffer().defaultPrevented).toBe(true);
    expect(installer.isReady).toBe(true);
    expect(news).toEqual(['ready']);
  });

  it('opens the request of the browser at once, with the latest offer, and uses it only once', async () => {
    const first = sendOffer();
    const second = sendOffer();
    const answer = installer.install();
    expect(second.prompt).toHaveBeenCalledOnce();
    expect(installer.isReady).toBe(true);

    await answer;
    expect(installer.isReady).toBe(false);
    await installer.install();
    expect(second.prompt).toHaveBeenCalledOnce();
    expect(first.prompt).not.toHaveBeenCalled();
  });

  it('keeps a new offer that arrives while the player answers the old one', async () => {
    let choose = () => {};
    sendOffer(undefined, new Promise<void>((resolve) => (choose = resolve)));
    const answer = installer.install();
    sendOffer();
    choose();
    await answer;
    expect(installer.isReady).toBe(true);
  });

  describe('when the browser does not count the tap yet, as at the press of the drawn A button', () => {
    const endTouch = (type = 'pointerup') => window.dispatchEvent(new Event(type));

    beforeEach(() => {
      Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { isActive: false } });
    });

    afterEach(() => {
      Reflect.deleteProperty(navigator, 'userActivation');
    });

    it('opens the request of the browser inside the end of the touch, once', async () => {
      const event = sendOffer();
      const answer = installer.install();
      const again = installer.install();
      expect(event.prompt).not.toHaveBeenCalled();
      expect(installer.isReady).toBe(true);

      endTouch();
      expect(event.prompt).toHaveBeenCalledOnce();

      endTouch();
      await Promise.all([answer, again]);
      expect(event.prompt).toHaveBeenCalledOnce();
      expect(installer.isReady).toBe(false);
    });

    it('keeps the offer when the touch is cancelled', async () => {
      const event = sendOffer();
      const answer = installer.install();
      endTouch('pointercancel');
      await answer;
      endTouch();
      expect(event.prompt).not.toHaveBeenCalled();
      expect(installer.isReady).toBe(true);

      const next = installer.install();
      endTouch();
      await next;
      expect(event.prompt).toHaveBeenCalledOnce();
    });

    it('asks with the offer that was waiting, and keeps a newer one', async () => {
      const first = sendOffer();
      const answer = installer.install();
      const second = sendOffer();
      endTouch();
      await answer;
      expect(first.prompt).toHaveBeenCalledOnce();
      expect(second.prompt).not.toHaveBeenCalled();
      expect(installer.isReady).toBe(true);
    });

    it('does not wait when the browser has offered nothing', async () => {
      await expect(installer.install()).resolves.toBeUndefined();
    });
  });

  it('opens the request at once when the tap already counts', async () => {
    Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { isActive: true } });
    const event = sendOffer();
    const answer = installer.install();
    expect(event.prompt).toHaveBeenCalledOnce();
    await answer;
    Reflect.deleteProperty(navigator, 'userActivation');
  });

  it.each([
    [
      'throws',
      () => {
        throw new DOMException('no', 'NotAllowedError');
      },
    ],
    ['refuses', () => Promise.reject(new DOMException('no', 'NotAllowedError'))],
  ])('stays calm when the request of the browser %s', async (_, prompt) => {
    sendOffer(prompt);
    await expect(installer.install()).resolves.toBeUndefined();
    expect(installer.isReady).toBe(false);
  });

  it('drops the offer and tells when the game has been installed, until it is stopped', () => {
    const listener = vi.fn();
    const stop = installer.on(listener);
    sendOffer();
    window.dispatchEvent(new Event('appinstalled'));
    expect(installer.isReady).toBe(false);
    expect(news).toEqual(['ready', 'installed']);

    stop();
    listener.mockClear();
    window.dispatchEvent(new Event('appinstalled'));
    expect(listener).not.toHaveBeenCalled();
  });
});
