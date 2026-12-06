/* WORLD compatibility: explicit P / photo button only; existing renderer and gallery protocol. */
(()=>{"use strict";const K=window.KRPG;if(!K)return;
K.onBuilt(()=>{const L=I18N.L,btn=K.addButton("etav-photo","📷",L("사진 찍기 (P)","Take photo (P)"),()=>{});btn.id="etav-photo-btn";
 window.EtaversePhoto.install({school:"army-rpg",place:L("가상 병영","Fictional camp"),ready:()=>!!K.renderer&&!!K.camera&&!!K.player&&!window.ArmyRollcall?.active,world:()=>{K.player.clearInput?.();return K}});
});})();
