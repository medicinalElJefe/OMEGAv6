import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const surfaces={
 'src/OmegaSideNavigatorR88.tsx':['A Gateway to Horizons global navigation toolbar',"src='/gateway-horizons-mark.svg'",'Recovered Gateway master menus','Show all registered Gateway destinations'],
 'src7/Omega7Root.tsx':['Search or ask Gateway','Classic workspace','A Gateway to Horizons'],
 'src/navigationRegistry.ts':['Ask Gateway, route intent'],
 'src7/capabilityMenuR512.ts':['current Gateway field'],
 'src/OmegaExperienceShellR257.tsx':['A GATEWAY TO HORIZONS',"src='/gateway-horizons-mark.svg'"],
 'src7/workspaces/CommandWorkspaceR439.tsx':['Ask Gateway','Gateway response'],
 'src7/capabilityRegistry.ts':["'Command Center':'Ask Gateway'"],
 'src/OmegaLauncher.tsx':['A Gateway to Horizons navigator'],
 'src/SourceBackedModesPanelR21.tsx':['R248 STAY','SCOPED_REPLAY',"data-canonical-mutation='false'",'179 historical mode definitions','62 canon authorities','f80539ff476afc65b7907155a235da55df6f8ec6249031c34f74c657ab833d70']
};
for(const [path,needles] of Object.entries(surfaces))for(const needle of needles)assert.ok(read(path).includes(needle),path+': '+needle);
assert.ok(read('public/gateway-horizons-mark.svg').includes('<svg'));
assert.ok(read('src/navigationRegistry.ts').includes('OMEGA_RECOVERED_MASTER_MENU_NAVIGATION_R289'));
assert.ok(read('src7/capabilityMenuR512.ts').includes('OMEGA_CAPABILITY_FIRST_MENU_R512'));
assert.ok(read('src/OmegaLauncher.tsx').includes('omega.v6.favorites'));
assert.ok(read('src7/Omega7Root.tsx').includes('omega7route'));
assert.ok(read('src/allModesAuthority.ts').includes('sourceModeEvaluations:179'));
assert.ok(read('src/allModesAuthority.ts').includes('canonAuthorities:62'));
console.log('Gateway menu identity, compatibility keys and scoped research display: PASS');

assert.ok(read('src/OmegaLauncher.tsx').includes("writePreference('omega.v6.panel',name);setOpen(false);onNavigate(name)"));
assert.ok(read('src/OmegaLauncher.tsx').includes("dataset.omegaNavPresent!=='true'"));
assert.ok(read('src/OmegaLauncher.tsx').includes('LAUNCHER_SURFACES.some(r=>r.name===v)'));
