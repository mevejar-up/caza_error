(function (CazaApp) {
  "use strict";

  const EVENT_TYPES = Object.freeze({
    STATE_SYNC: "STATE_SYNC",
    SORT_ANIMATION: "SORT_ANIMATION",
    PING: "PING",
    PONG: "PONG",
    PROJECTOR_START_CLICK: "PROJECTOR_START_CLICK"
  });

  function createSyncClient(options) {
    const opts = options || {};
    const role = opts.role === "projector" ? "projector" : "presenter";
    const onMessage = typeof opts.onMessage === "function" ? opts.onMessage : function () {};
    const onStatusChange = typeof opts.onStatusChange === "function" ? opts.onStatusChange : function () {};

    const channelName = (CazaApp.CONSTANTS && CazaApp.CONSTANTS.CHANNEL_NAME) || "caza-de-la-falta";
    const seenIds = [];
    const seenSet = new Set();
    let msgCounter = 0;
    let bc = null;
    let projectorWindow = null;

    if (typeof BroadcastChannel !== "undefined") {
      try {
        bc = new BroadcastChannel(channelName);
      } catch (err) {
        bc = null;
      }
    }

    function nextMsgId() {
      msgCounter += 1;
      return role + "-" + Date.now() + "-" + msgCounter;
    }

    function markSeen(id) {
      if (!id) return false;
      if (seenSet.has(id)) return true;
      seenSet.add(id);
      seenIds.push(id);
      if (seenIds.length > 100) {
        const oldest = seenIds.shift();
        seenSet.delete(oldest);
      }
      return false;
    }

    function isConnected() {
      if (role === "presenter") {
        return Boolean(projectorWindow && !projectorWindow.closed);
      }
      return Boolean((window.opener && !window.opener.closed) || bc);
    }

    function emit(type, payload) {
      const envelope = {
        type: type,
        msgId: nextMsgId(),
        timestamp: Date.now(),
        payload: payload || {}
      };
      markSeen(envelope.msgId);

      if (bc) {
        try {
          bc.postMessage(envelope);
        } catch (err) {
          // Fallback continúa vía postMessage
        }
      }

      if (role === "presenter" && projectorWindow && !projectorWindow.closed) {
        try {
          projectorWindow.postMessage(envelope, "*");
        } catch (err) {
          // Ignorar
        }
      }

      if (role === "projector" && window.opener && !window.opener.closed) {
        try {
          window.opener.postMessage(envelope, "*");
        } catch (err) {
          // Ignorar
        }
      }
    }

    function handleIncoming(data, sourceWindow) {
      if (!data || typeof data !== "object" || !data.type) return;
      if (!EVENT_TYPES[data.type]) return;
      if (markSeen(data.msgId)) return;

      if (role === "presenter" && sourceWindow && sourceWindow !== window) {
        projectorWindow = sourceWindow;
        onStatusChange(isConnected());
      }

      if (data.type === EVENT_TYPES.PING) {
        emit(EVENT_TYPES.PONG, { origen: role });
      }

      onMessage(data);
    }

    if (bc) {
      bc.onmessage = function (ev) {
        handleIncoming(ev.data, null);
      };
    }

    window.addEventListener("message", function (ev) {
      handleIncoming(ev.data, ev.source);
    });

    function openProjector() {
      const winName = (CazaApp.CONSTANTS && CazaApp.CONSTANTS.PROJECTOR_WINDOW_NAME) || "CazaProyector";
      const opened = window.open("proyector.html", winName);
      if (opened) {
        projectorWindow = opened;
        try {
          opened.focus();
        } catch (err) {
          // Ignorar
        }
        onStatusChange(isConnected());
      }
      return opened;
    }

    return {
      emit: emit,
      openProjector: openProjector,
      isConnected: isConnected,
      hasWindowRef: function () { return Boolean(projectorWindow && !projectorWindow.closed); }
    };
  }

  CazaApp.SYNC_EVENTS = EVENT_TYPES;
  CazaApp.createSyncClient = createSyncClient;
})(window.CazaApp = window.CazaApp || {});
