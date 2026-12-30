/* TIC TAC GO, for trying things out: nothing but Timmy's lesson. GO! on the poster leads to Kindergarten, and when it is over the poster stands there again. Loaded last, by tools/testdrive.js OUT lesson only; the game itself knows nothing about it */
(function (BT) {
  'use strict';
  const UI = BT.UI, T = BT.Cine.title; let been = false; BT.Stage.talk = true;
  UI.css('#poster .words, #poster nav { display: none !important; }');
  UI.title = () => new Promise((done) => {
    const line = been ? 'play the lesson again' : 'the lesson with timmy';
    T.ask({ line, does: { go: async () => { await T.go(); been = true; done({ action: 'kindergarten' }); }, 'new day': null, homework: null, records: null, settings: null }, names: { go: 'GO! ' + line } });
  });
})(window.BT = window.BT || {});
