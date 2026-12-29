const FlowerShopEmbed = (() => {
  const PROTOCOL_VERSION = 1;
  const PREFIX = "flower-shop:";
  const READY_INTERVAL = 500;
  const STATE_INTERVAL = 400;
  const CONTROLS = new Map([["ArrowUp", "up"], ["ArrowLeft", "left"], ["ArrowRight", "right"], ["ArrowDown", "down"], ["a", "a"], ["b", "b"]]);

  /** Tells whether a host game opened this page in its own iframe. */
  function isEmbedded() {
    return location.hash === "#incorporato" && window.parent !== window;
  }

  /** Waits for the host game, then runs the game with the state, seeds and settings it sends. Never touches localStorage. */
  function start(game) {
    let phase = "waiting";
    let readyTimer = 0;
    let stateTimer = 0;
    let pausedFocus = null;

    const send = (type, content = {}) => window.parent.postMessage({ type: PREFIX + type, version: PROTOCOL_VERSION, ...content }, location.origin);
    const sendReady = () => {
      send("ready", { catalog: FlowerShopGame.listCatalog() });
      readyTimer = setTimeout(sendReady, READY_INTERVAL);
    };
    const sendState = () => {
      clearTimeout(stateTimer);
      stateTimer = 0;
      send("state", { state: FlowerShopGame.loadState() });
    };
    const scheduleState = () => {
      if (phase === "open" && !stateTimer) stateTimer = setTimeout(sendState, STATE_INTERVAL);
    };

    const close = () => {
      if (phase !== "open") return;
      phase = "closed";
      clearTimeout(stateTimer);
      game.inert = true;
      send("close", { state: FlowerShopGame.loadState() });
    };
    const addCityButton = () => {
      const cityButton = document.createElement("button");
      cityButton.type = "button";
      cityButton.id = "city";
      cityButton.textContent = "Torna in città";
      cityButton.addEventListener("click", close);
      game.querySelector(".fs-header-row").prepend(cityButton);
      game.querySelector('[data-action="toggle-sound"]').hidden = true;
    };

    const open = ({ state = null, seeds, sound, reducedMotion }) => {
      if (phase !== "waiting") return;
      clearTimeout(readyTimer);
      if (!Array.isArray(seeds)) {
        send("error", { code: "open" });
        return;
      }
      try {
        FlowerShopGame.saveState({ ...FlowerShopGame.restoreState(state), soundOn: sound !== false });
        seeds.forEach((seedId) => FlowerShopGame.giveSeed(seedId));
        FlowerShopGame.watchState(scheduleState);
        game.classList.toggle("is-motion-reduced", reducedMotion === true);
        phase = "open";
        FlowerShopGame.mount(game);
        addCityButton();
      } catch (error) {
        phase = "waiting";
        console.error(error);
        send("error", { code: "state" });
      }
    };
    const pressKey = ({ key, down }) => {
      if (phase === "open" && down === true && !game.inert && CONTROLS.has(key)) FlowerShopFrame.pressControl(CONTROLS.get(key), game);
    };
    const pause = ({ on }) => {
      const isPaused = on === true;
      if (phase !== "open" || game.inert === isPaused) return;
      if (isPaused) pausedFocus = document.activeElement;
      game.inert = isPaused;
      if (!isPaused && game.contains(pausedFocus)) pausedFocus.focus({ preventScroll: true });
    };
    const handlers = new Map([["open", open], ["key", pressKey], ["pause", pause], ["close", close]]);

    window.addEventListener("message", ({ origin, source, data }) => {
      if (origin !== location.origin || source !== window.parent) return;
      if (typeof data?.type !== "string" || !data.type.startsWith(PREFIX)) return;
      const handle = handlers.get(data.type.slice(PREFIX.length));
      if (!handle) return;
      if (data.version !== PROTOCOL_VERSION) {
        send("error", { code: "version" });
        return;
      }
      handle(data);
    });
    game.addEventListener("pointerdown", () => game.classList.remove("is-using-controls"));
    window.addEventListener("pagehide", () => {
      if (phase === "open") sendState();
    });
    sendReady();
  }

  return { isEmbedded, start };
})();
