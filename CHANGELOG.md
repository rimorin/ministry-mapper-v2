## [2.26.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.25.0...v2.26.0) (2027-01-01)

### Features

* offer an emailed code first on the sign-in page ([91ccd27](https://github.com/rimorin/ministry-mapper-v2/commit/91ccd277f36d204da424754a95e6d818de5dd30e))

## [2.25.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.24.7...v2.25.0) (2027-01-01)

### Features

* invite a member by email and sign in with an emailed code ([6ad295e](https://github.com/rimorin/ministry-mapper-v2/commit/6ad295e54f7ef914b86c3ba2eaa5372ae26e8795))

## [2.24.7](https://github.com/rimorin/ministry-mapper-v2/compare/v2.24.6...v2.24.7) (2026-12-26)

### Bug Fixes

* delete saved maps when the server refuses an account ([57e4b42](https://github.com/rimorin/ministry-mapper-v2/commit/57e4b42c61122ba8ab9b85f26db7199e63b9a73d))
* keep share link ids out of storage error logs ([de82231](https://github.com/rimorin/ministry-mapper-v2/commit/de8223148d5350d01a923cd07809f0a972ae2d87))

## [2.24.6](https://github.com/rimorin/ministry-mapper-v2/compare/v2.24.5...v2.24.6) (2026-12-26)

### Bug Fixes

* delete a link's read-messages marker on sign-out and when the link ends ([2714c4b](https://github.com/rimorin/ministry-mapper-v2/commit/2714c4b53a288bbad5dd7be73d31081a50b2df02))
* delete saved maps from the phone on sign-out and when a link ends ([2302d6d](https://github.com/rimorin/ministry-mapper-v2/commit/2302d6d86a8efc469ddffdd48adb393d2243209b))
* keep share link ids out of analytics and notes out of error reports ([7af512f](https://github.com/rimorin/ministry-mapper-v2/commit/7af512f638fcbef53eddadcb5a9a855e9f5fc180))

## [2.24.5](https://github.com/rimorin/ministry-mapper-v2/compare/v2.24.4...v2.24.5) (2026-12-24)

### Bug Fixes

* **deps:** update React Hook Form, Sentry, i18next, TypeScript 7.1, Vite and other packages ([486de9c](https://github.com/rimorin/ministry-mapper-v2/commit/486de9cbb6463702a2610f0369cef92d7a8988f3))

## [2.24.4](https://github.com/rimorin/ministry-mapper-v2/compare/v2.24.3...v2.24.4) (2026-12-20)

### Bug Fixes

* keep the notes box in view above a small phone's keyboard ([2962594](https://github.com/rimorin/ministry-mapper-v2/commit/29625946300062c3fe3ced215b40a8dc4995d89a))

## [2.24.3](https://github.com/rimorin/ministry-mapper-v2/compare/v2.24.2...v2.24.3) (2026-12-20)

### Bug Fixes

* keep the notes box visible and typing in order on Android ([987a495](https://github.com/rimorin/ministry-mapper-v2/commit/987a495d2f66a429076c0d7496cd712fac024fbc))

## [2.24.2](https://github.com/rimorin/ministry-mapper-v2/compare/v2.24.1...v2.24.2) (2026-12-20)

### Bug Fixes

* theme colours on route labels, 2 MB in the file error fallback ([0d2cff6](https://github.com/rimorin/ministry-mapper-v2/commit/0d2cff6365deaef6bf5291a392636d5667b09e11))

## [2.24.1](https://github.com/rimorin/ministry-mapper-v2/compare/v2.24.0...v2.24.1) (2026-12-17)

### Bug Fixes

* confirm dialog closes on Escape, returns focus and ignores a double tap ([e3e2b5f](https://github.com/rimorin/ministry-mapper-v2/commit/e3e2b5f4717b0bf69b51b41ee19af72ba1001c06))
* fade between list and map views ([0e1d568](https://github.com/rimorin/ministry-mapper-v2/commit/0e1d568364661384e6ff972ee419b414c65a7e95))
* fade the new view in without waiting for the old one ([f6efaec](https://github.com/rimorin/ministry-mapper-v2/commit/f6efaec4339c08c52648741310ee86988975c1d5))
* give the not home badge room in the status tiles ([13b7d04](https://github.com/rimorin/ministry-mapper-v2/commit/13b7d0450877a5cdff51f15b49d932f7499c0007))
* hide a zero not home badge, theme its colours and translate the sync labels ([6dcdac7](https://github.com/rimorin/ministry-mapper-v2/commit/6dcdac7e50609069c77a4fe5048fcdbe158301ec))
* keep the territory header buttons on screen on phones ([31de8ec](https://github.com/rimorin/ministry-mapper-v2/commit/31de8ec567223de4ad9c31ac9934b4dc47747efe))
* label the territory delete button and keep it secondary ([144f9e0](https://github.com/rimorin/ministry-mapper-v2/commit/144f9e055e285f4af22d447e92b0af7163737dd2))
* larger touch targets and status labels in the address sheet ([3934910](https://github.com/rimorin/ministry-mapper-v2/commit/3934910e28b20d75e2f72637c24b4e37bf157766))
* move less-used map actions into a menu on phones ([2ac5ebd](https://github.com/rimorin/ministry-mapper-v2/commit/2ac5ebdb0413616a8fe15ddcbabac69be4a10ed9))
* move territory delete from the sidebar into Change Details ([7d4f59a](https://github.com/rimorin/ministry-mapper-v2/commit/7d4f59a78ac5b1630071bd4cfce04f38e85c1769))
* open maps without a saved location instead of crashing ([5b89486](https://github.com/rimorin/ministry-mapper-v2/commit/5b894864d9534ca02e688475429d5325ac25cd7f))
* raise input border, focus and muted text contrast ([1e077cc](https://github.com/rimorin/ministry-mapper-v2/commit/1e077cccdbd49d1460d5f07dc2ad9310e442832d))
* show territory progress green as it nears completion ([24f3468](https://github.com/rimorin/ministry-mapper-v2/commit/24f34687fe857d56b35bdd0225d3515474c0e486))
* taller household picker, no gap in progress percent, status labels on one line ([8b9ebe3](https://github.com/rimorin/ministry-mapper-v2/commit/8b9ebe379db8dede4a0a671d7b01ed2670e3074c))

## [2.24.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.23.0...v2.24.0) (2026-12-16)

### Features

* mark the assistant's changes for the audit log ([0c0f696](https://github.com/rimorin/ministry-mapper-v2/commit/0c0f6960b4725b739992fd9dd861603f89075174))

## [2.23.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.22.1...v2.23.0) (2026-12-14)

### Features

* ask for sign-in on links kept to accounts ([04dad6e](https://github.com/rimorin/ministry-mapper-v2/commit/04dad6ecd0b4fd5467c43e6d8bf5dd387ed61aa7))
* keep Add to Home Screen in the account menu ([6f14ab6](https://github.com/rimorin/ministry-mapper-v2/commit/6f14ab632e5c05a4de95a95c46b3954a71eae24c))
* picture guide for adding the app to an iPhone Home Screen ([907ede0](https://github.com/rimorin/ministry-mapper-v2/commit/907ede08da4068baef491c9d30c142c2ccc9b13a))

### Bug Fixes

* drop the home-bar gap under sheet buttons while typing ([f23380c](https://github.com/rimorin/ministry-mapper-v2/commit/f23380c50b5d620667de6e21236ebd9607b38f44))
* keep sheet buttons above the keyboard and the message box above the home bar ([efced8d](https://github.com/rimorin/ministry-mapper-v2/commit/efced8dd16d1804cd1c1fda008b60e1745253181))
* keep sheet buttons and the sidebar footer above the home bar ([ad92cb0](https://github.com/rimorin/ministry-mapper-v2/commit/ad92cb09248fdbcff35bec56ae08dfa82fee52cf))
* stop the personal link calendar at 240 days ([77aa07f](https://github.com/rimorin/ministry-mapper-v2/commit/77aa07f7f7ba86211c88ad3032e45c31cb0f58d0))

## [2.22.1](https://github.com/rimorin/ministry-mapper-v2/compare/v2.22.0...v2.22.1) (2026-12-12)

### Bug Fixes

* scrub 25-character share link ids from Sentry events ([428232b](https://github.com/rimorin/ministry-mapper-v2/commit/428232b37a6824ec9ea1d21267aeb98f3a6c2fa4))

## [2.22.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.21.1...v2.22.0) (2026-12-11)

### Features

* attach up to 10 photos to an assistant question ([3411271](https://github.com/rimorin/ministry-mapper-v2/commit/341127138d7cda3a81b8c1da5477fe893c71b1e4))
* confirm a file's new maps together in the assistant ([438a4f6](https://github.com/rimorin/ministry-mapper-v2/commit/438a4f6c0a66dbaf6d8d0b1d924641da15bbfce1))
* show distance and directions on each map in My Maps ([c80bf04](https://github.com/rimorin/ministry-mapper-v2/commit/c80bf04537a768e8a905697079ef7345c4ba050e))

## [2.21.1](https://github.com/rimorin/ministry-mapper-v2/compare/v2.21.0...v2.21.1) (2026-12-11)

### Bug Fixes

* clear a copied pin when a house is saved ([518dd2b](https://github.com/rimorin/ministry-mapper-v2/commit/518dd2bc6260a87ee4aa9ecf3fdb06892d05279c))
* send a publisher's congregation to feature flags ([2c6c8d1](https://github.com/rimorin/ministry-mapper-v2/commit/2c6c8d186e160c0c0adf6d648b61b5e3c040bb9d))

## [2.21.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.20.0...v2.21.0) (2026-12-11)

### Features

* easier to find your way on the maps ([8299a52](https://github.com/rimorin/ministry-mapper-v2/commit/8299a52a8612b798c6fc9d8a17b88844aaba442e))
* show house numbers on map markers ([6ef995a](https://github.com/rimorin/ministry-mapper-v2/commit/6ef995a242c91f2ab5ad6ae18e63718877142d50))

### Bug Fixes

* allow pinch zoom ([c82c011](https://github.com/rimorin/ministry-mapper-v2/commit/c82c011b2a334ee2c3b2dd5cc7239c5c9317f289))
* cut long house numbers on map markers ([a9e9f29](https://github.com/rimorin/ministry-mapper-v2/commit/a9e9f29ffcfcb2c4c253c168e71ebf1fce99781e))
* stop address pins piling up on the map's point ([cce940e](https://github.com/rimorin/ministry-mapper-v2/commit/cce940ec88fbece7622d23f8202da797ebd6b2a8))
* use a clearer icon for show all ([d4a0161](https://github.com/rimorin/ministry-mapper-v2/commit/d4a0161cf5191aaf488d9b46d9f23a13e89adce2))

## [2.20.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.19.1...v2.20.0) (2026-12-09)

### Features

* tint units someone else just changed ([fc7da56](https://github.com/rimorin/ministry-mapper-v2/commit/fc7da56ef97c9585ce878cf2999f8fae78d2b468))

### Bug Fixes

* calmer buttons, dialogs and overlays ([8806137](https://github.com/rimorin/ministry-mapper-v2/commit/8806137bfb421a4f0a79f4434edbb6ad5a41a653))
* calmer, leaner motion ([69100ab](https://github.com/rimorin/ministry-mapper-v2/commit/69100ab58ffbd9ceac8cee05a2ca63c60a39595e))
* close a modal that crashes instead of blanking the app ([99952f3](https://github.com/rimorin/ministry-mapper-v2/commit/99952f3d4375b1381f00afcc95ffc661b2904f52))
* dark and light launch screens on iPhone and iPad ([e2f532e](https://github.com/rimorin/ministry-mapper-v2/commit/e2f532e6f10f839c3e8686651b1dd6cfc45c2a93))
* faster territory switch and steady sort rows ([9e7f6f6](https://github.com/rimorin/ministry-mapper-v2/commit/9e7f6f661d316a0c9aac05cc48cec84785c443d1))
* fill the whole cell with the live tint ([caf03a5](https://github.com/rimorin/ministry-mapper-v2/commit/caf03a5c92ad733762d8aff4b7a4bb2912a6ed97))
* give each screen its own request keys for members and groups ([5a94788](https://github.com/rimorin/ministry-mapper-v2/commit/5a94788828f91ea080db3bc8c544162c78ffef82))
* green progress bars and a relative last-updated time ([8801e79](https://github.com/rimorin/ministry-mapper-v2/commit/8801e79cd3df6c4c2d44b77334267cd8bf1982b8))
* keep the version label inside the phone's safe area ([08eccdc](https://github.com/rimorin/ministry-mapper-v2/commit/08eccdc77ba47626aac67fe920649bc480b97261))
* let the code that opened a crashed modal carry on ([9884a7e](https://github.com/rimorin/ministry-mapper-v2/commit/9884a7e7265d2ff3f3b359b81df1e6c4157f4c5a))
* lighter type and status icons ([66ff92f](https://github.com/rimorin/ministry-mapper-v2/commit/66ff92fab304fd32b8f038b6e2fe2602625ad7b7))
* no change tint when live data replaces a saved copy ([090f405](https://github.com/rimorin/ministry-mapper-v2/commit/090f405c7b0aba3975276dd9c9c247d7f16d3b1d))
* placeholders for loading lists and calmer motion ([68f0794](https://github.com/rimorin/ministry-mapper-v2/commit/68f07941b47dccbf7ee8cdeb79882b46dff2f70b))
* stale listeners, races and derived state in the admin shell and map tools ([2e5b516](https://github.com/rimorin/ministry-mapper-v2/commit/2e5b516b07962fed8267c079384fcdea147e993c))
* tint changes from others on a shared link ([09219b7](https://github.com/rimorin/ministry-mapper-v2/commit/09219b7e110ddf4d03b42920871069c74f5eb1b8))

### Performance Improvements

* load motion without the layout engine ([51c3217](https://github.com/rimorin/ministry-mapper-v2/commit/51c321713b0ea3dd6d7e61c2ae3d24ea13cf253e))

## [2.19.1](https://github.com/rimorin/ministry-mapper-v2/compare/v2.19.0...v2.19.1) (2026-12-08)

### Bug Fixes

* keep a link's instructions and My Maps on the phone for use without signal ([d94ff0e](https://github.com/rimorin/ministry-mapper-v2/commit/d94ff0e24b9ace01aacc9d8f71741cee7f3461b4))
* show a map's saved addresses on weak or no signal ([6d8794b](https://github.com/rimorin/ministry-mapper-v2/commit/6d8794b6d44354d5fea7b3ea273b4865d09e2118))

## [2.19.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.18.0...v2.19.0) (2026-12-07)

### Features

* explain blocked notifications on My Maps and share one push state ([ecbf456](https://github.com/rimorin/ministry-mapper-v2/commit/ecbf45613085b6512c853d85d2cd50114d4269ab))
* notify publishers on their phone when they are given a map ([c461e00](https://github.com/rimorin/ministry-mapper-v2/commit/c461e000123325d32cd3b84b5256fcfbc634b9af))
* show the logo in Android's status bar for map notifications ([c9b020a](https://github.com/rimorin/ministry-mapper-v2/commit/c9b020a1f2b67b383114885e3299c285e5b6056e))
* tell iPhone users the Home Screen app brings map notifications ([936c7de](https://github.com/rimorin/ministry-mapper-v2/commit/936c7decd005a3863be9fd20a830de726ab58eba))

### Bug Fixes

* keep toasts, back-to-top and list ends clear of the iPhone home bar ([ba2e15a](https://github.com/rimorin/ministry-mapper-v2/commit/ba2e15ac33f9af1fd6e768691fb5ca2dd323197f))
* offer push in a phone's browser, not only in the installed app ([af2906c](https://github.com/rimorin/ministry-mapper-v2/commit/af2906c8e6e0bb8129c60f1ecbe05dcdad422a6a))
* put the setup cards above My Maps and clear the iPhone home bar ([ca916f9](https://github.com/rimorin/ministry-mapper-v2/commit/ca916f9790045eaf94f6ad081381d4a7a67a7956))
* save the push subscription once when two cards resync together ([53f5262](https://github.com/rimorin/ministry-mapper-v2/commit/53f5262720253cb69cab80de82b028505f5c0cf8))

## [2.18.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.17.2...v2.18.0) (2026-12-06)

### Features

* messages inbox, live instructions banner and chat thread ([ee8afee](https://github.com/rimorin/ministry-mapper-v2/commit/ee8afeeaeee4fecb16b372ed36e520ee67b9d1fc))

### Bug Fixes

* keep map messages and the inbox to their own map and congregation ([99fa8e8](https://github.com/rimorin/ministry-mapper-v2/commit/99fa8e8764d3a6b20aef565f1a13d812f6f7e128))
* keep pinned instructions from crowding the map and messages ([647e58d](https://github.com/rimorin/ministry-mapper-v2/commit/647e58d7ec16bde308a30d9428185007b2c10e4a))
* use a wide link preview image instead of the square app icon ([51a1f6d](https://github.com/rimorin/ministry-mapper-v2/commit/51a1f6d698fa8d82638edebf0b8790f63eeb3fcb))

### Performance Improvements

* keep realtime subscriptions when the tab comes back ([39f6de0](https://github.com/rimorin/ministry-mapper-v2/commit/39f6de0933666961071aca3461706137799f54ee))
* load the opening page's code during the flag check ([10df3cc](https://github.com/rimorin/ministry-mapper-v2/commit/10df3cc77d4bd32f9545a5e7c4a20c4a56e906ef))
* re-render only the changed row when an address status changes ([098769f](https://github.com/rimorin/ministry-mapper-v2/commit/098769f372c00e98a28eb66f4735d0c00d25d381))

## [2.17.2](https://github.com/rimorin/ministry-mapper-v2/compare/v2.17.1...v2.17.2) (2026-12-04)

### Bug Fixes

* drop an expired sign-in token so share links open ([47366a6](https://github.com/rimorin/ministry-mapper-v2/commit/47366a6ca4457e039f6f498ec023b046c586cb78))

## [2.17.1](https://github.com/rimorin/ministry-mapper-v2/compare/v2.17.0...v2.17.1) (2026-12-04)

### Bug Fixes

* lowercase the email on sign-up and forgot password ([aa983cf](https://github.com/rimorin/ministry-mapper-v2/commit/aa983cf0dc580aa40ef1caa70520504a61e8b5d6))

## [2.17.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.16.0...v2.17.0) (2026-12-02)

### Features

* add members through the account search, and People fixes ([491fba2](https://github.com/rimorin/ministry-mapper-v2/commit/491fba24d3de1f82f63857a637dbd95bb13b9744))
* clearer Add member search, errors and confirmation ([5ea0707](https://github.com/rimorin/ministry-mapper-v2/commit/5ea07076d82d700ec5a61232216fbbd02b7de374))
* clearer member picking when assigning a map ([95ac1bb](https://github.com/rimorin/ministry-mapper-v2/commit/95ac1bb2c148eb37732e7b501b6b8031a72253d8))

### Bug Fixes

* count people in no group as the Members tab lists them ([edbc25d](https://github.com/rimorin/ministry-mapper-v2/commit/edbc25d9eabb9cafd305c0e724670ed739c3fd64))
* filter People by group from a menu beside the search ([e3582a0](https://github.com/rimorin/ministry-mapper-v2/commit/e3582a0cf98f59dac5ca8c624733bd41b3a53bf4))
* lay out the assign dialog at once, the member search loading inside it ([b24a123](https://github.com/rimorin/ministry-mapper-v2/commit/b24a12300879d9213dc392855e26bb44bbdde5ca))
* show release-note bullets as a normal-weight bulleted list ([8a9dd39](https://github.com/rimorin/ministry-mapper-v2/commit/8a9dd394d19089718d12541c3d52e1eedacb4e0b))
* stop the Add member list flashing on every letter ([01aba2a](https://github.com/rimorin/ministry-mapper-v2/commit/01aba2a48b4859a970abbb8f954f37b22c4ad01b))

## [2.16.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.15.0...v2.16.0) (2026-12-01)

### Features

* a "What can you do?" starter for the assistant ([4f71416](https://github.com/rimorin/ministry-mapper-v2/commit/4f71416b1847469f6fe53eff17c643a0d471c67a))
* assistant cards for groups, onboarding, map files and many maps ([4d624fd](https://github.com/rimorin/ministry-mapper-v2/commit/4d624fd83b4300162a072ef63bfd3a8985765a84))

### Bug Fixes

* assistant card fixes from review ([b3cd805](https://github.com/rimorin/ministry-mapper-v2/commit/b3cd80533ee65f65717fc20be1608c813b269178))
* hide the delete button on a map's last unit ([8ea4da0](https://github.com/rimorin/ministry-mapper-v2/commit/8ea4da092886c9f566c702ec1c71882768576a4a))
* keep browser translation from breaking the map page ([9fae7b4](https://github.com/rimorin/ministry-mapper-v2/commit/9fae7b4ffedf83ad98484cf6fe64e9891b85c230))
* stop reporting ended sessions to Sentry ([09a71ac](https://github.com/rimorin/ministry-mapper-v2/commit/09a71ac25d88f6582d9b1f856504b804c4d2d5ee))

## [2.15.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.14.0...v2.15.0) (2026-11-28)

### Features

* filter the member picker by several groups and simplify its rows ([914c449](https://github.com/rimorin/ministry-mapper-v2/commit/914c4491a46f0ea3329b6ddada3a652c8e205445))

## [2.14.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.13.1...v2.14.0) (2026-11-28)

### Features

* load app updates on the next screen change or after a long break ([66d1b3e](https://github.com/rimorin/ministry-mapper-v2/commit/66d1b3eaa2aec0b1d9587cd73b9b9e363683cd0a))

## [2.13.1](https://github.com/rimorin/ministry-mapper-v2/compare/v2.13.0...v2.13.1) (2026-11-27)

### Bug Fixes

* keep a bottom sheet's buttons above the phone keyboard ([b87c854](https://github.com/rimorin/ministry-mapper-v2/commit/b87c8544f8ccd18829cefcaa81bd9cc637088103))

## [2.13.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.12.0...v2.13.0) (2026-11-27)

### Features

* change a member's groups from their dialog in People ([e978f4c](https://github.com/rimorin/ministry-mapper-v2/commit/e978f4ce912271199259365f94eefee21e87ee18))
* choose a new member's groups when inviting them ([d509696](https://github.com/rimorin/ministry-mapper-v2/commit/d509696a1b1715d1ef9ec7f4df5cca6188cf6683))
* gather members, invites and groups under People ([6e58a4d](https://github.com/rimorin/ministry-mapper-v2/commit/6e58a4dda0e85d34e49491d2162a61856d67b70a))
* give a link to accounts and to people without one from separate boxes ([621cb14](https://github.com/rimorin/ministry-mapper-v2/commit/621cb1424603d0c1643740f6e5fd9e719c5dd4fc))
* lead sign-in with Google and Apple and rebuild the account screens ([f39ee87](https://github.com/rimorin/ministry-mapper-v2/commit/f39ee87161c25aedeab2b89cedec43a379fde10d))
* narrow the member picker by group, managed from a Groups screen ([1a6586b](https://github.com/rimorin/ministry-mapper-v2/commit/1a6586b6d44411a8e9ecc80c76c71cbe0c2b374c))
* new logo, built from one drawing and served from the asset host ([e88d326](https://github.com/rimorin/ministry-mapper-v2/commit/e88d326588fdb97b9dfa6722c54764e006f20d52))
* pick accounts from a phone-sized panel that shows who holds a map ([2def563](https://github.com/rimorin/ministry-mapper-v2/commit/2def56359833e0c19fa1ee2629b3701f83d5e63b))
* say what happens next on every sign-up and password screen ([1ef530e](https://github.com/rimorin/ministry-mapper-v2/commit/1ef530e37e8cd9673a00d45ed246a31e4401a614))
* search and filter by role when selecting a user ([779e950](https://github.com/rimorin/ministry-mapper-v2/commit/779e950c41ad29031bbb61e76a28ca64091016aa))
* show a publisher's congregations under My Maps ([7962001](https://github.com/rimorin/ministry-mapper-v2/commit/7962001c55ef33761eb3b42a531ffef153e7246a))
* show each member's groups in People and call accounts members ([2e26de8](https://github.com/rimorin/ministry-mapper-v2/commit/2e26de8f6c53a28dce8690da28388b460621a60d))
* show the list panels as a centred dialog on wider screens ([f8e18e9](https://github.com/rimorin/ministry-mapper-v2/commit/f8e18e97242fb088641ec5140b88df10074b08bb))
* show the logo without its tile inside the app ([6be0fc1](https://github.com/rimorin/ministry-mapper-v2/commit/6be0fc15954c583fbb4460074d3b7beccf22776e))
* show what is left on each map in My Maps ([d4da1a1](https://github.com/rimorin/ministry-mapper-v2/commit/d4da1a1f64211d6387e9564cb08df49187597639))
* smooth the publisher's first sign-in, ended maps and return visits ([6366d7c](https://github.com/rimorin/ministry-mapper-v2/commit/6366d7c810bd9eceb2923723a9ebe1776011e629))
* start the assignment email switch off ([b2f52e1](https://github.com/rimorin/ministry-mapper-v2/commit/b2f52e134843771e22477d56ddfa31cf6b210bd4))
* target flags by role, congregation and group, publishers included ([be14e11](https://github.com/rimorin/ministry-mapper-v2/commit/be14e112dd5952ef0c146fd4a12d48ea42d6d71a))
* tidy the My Maps cards and the publisher's account menu ([2c667a2](https://github.com/rimorin/ministry-mapper-v2/commit/2c667a21158e21226acc3daa8174d771a85c04a7))

### Bug Fixes

* don't flash the staff sidebar before a publisher's page ([e53958c](https://github.com/rimorin/ministry-mapper-v2/commit/e53958cbd26795a5cf67b274858e80f2be873d9f))
* escape text placed into map labels ([011f416](https://github.com/rimorin/ministry-mapper-v2/commit/011f416d8e982860246bdc029bd3e3034625a076))
* even out release note pictures and explain an expired email link ([73baea1](https://github.com/rimorin/ministry-mapper-v2/commit/73baea1b8448730cccd60b7b61757f223227aa2f))
* fit the member role dialog on phones and make removal its own action ([514424c](https://github.com/rimorin/ministry-mapper-v2/commit/514424c1327cb68099d9e660b35ed9d31c981364))
* keep release notes away from publishers and first visits ([d24a4b0](https://github.com/rimorin/ministry-mapper-v2/commit/d24a4b0e42496ac677d77ce5e8d9d5e1f25a0529))
* keep the member list from showing around the Done button ([cafdf07](https://github.com/rimorin/ministry-mapper-v2/commit/cafdf07e7a6ed49d0ed6973812997f943e29e99c))
* keep the member search in view on phones and lead it into Confirm ([7d5ea1f](https://github.com/rimorin/ministry-mapper-v2/commit/7d5ea1f2a35ad0afb0b62638565002901a6baae2))
* keep the sign-in button busy until the provider's page opens ([caf10c5](https://github.com/rimorin/ministry-mapper-v2/commit/caf10c5ffc74be26fb480b66fa550f9c2216c76d))
* put Cancel and the main button side by side in dialogs on phones ([5c20a4d](https://github.com/rimorin/ministry-mapper-v2/commit/5c20a4db4bc64c2f93370fb6217861119c1d7f41))
* say a conductor gives maps to publishers, not only as links ([5af310e](https://github.com/rimorin/ministry-mapper-v2/commit/5af310ecf1cdb61494e37060a3a324af758bc0f0))
* say a resent code failed, and offer a retry when an empty My Maps fails to refresh ([53076d9](https://github.com/rimorin/ministry-mapper-v2/commit/53076d9cfcba4a98ddd1b499f5deab23bf8aa586))
* send less address detail to error reports ([9eea837](https://github.com/rimorin/ministry-mapper-v2/commit/9eea837c20a2436415c179793c7dde595638433b))
* show a tick beside members already picked ([989671e](https://github.com/rimorin/ministry-mapper-v2/commit/989671eb26a779a2ce89f64beefc16cd6515650e))
* show only the count on the link dialog's Confirm button ([06c37d0](https://github.com/rimorin/ministry-mapper-v2/commit/06c37d08ff120acb54a32759d64d119d97741b83))

## [2.12.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.11.0...v2.12.0) (2026-11-21)

### Features

* add a publisher role with a My maps page ([dcbe7ee](https://github.com/rimorin/ministry-mapper-v2/commit/dcbe7eee7debf9974d2e75c895fc00bcaf5ec031))
* confirm an answer's link cards together and pick accounts on quick links ([09091f3](https://github.com/rimorin/ministry-mapper-v2/commit/09091f32580eeef5b9088ec2e0a0f9690ba21837))
* label the assistant's members function and its columns ([70a7c2e](https://github.com/rimorin/ministry-mapper-v2/commit/70a7c2e2d3b049c5e7fb2d0e42c5d484ad72a15e))
* look for an assistant quick link's map from a named place or the group's first map ([7a77fd8](https://github.com/rimorin/ministry-mapper-v2/commit/7a77fd8b364163bbcbc6b7c25971132479cf8491))
* offer Sign in with Apple when the backend has it switched on ([42ef783](https://github.com/rimorin/ministry-mapper-v2/commit/42ef783470093b5f95fc43aa039e05245a2396e4))
* pick member accounts on assistant share link cards ([7b91de3](https://github.com/rimorin/ministry-mapper-v2/commit/7b91de3f12ff22a87fb9209d51557bfc65ef6e89))
* show who already holds a link when a quick link is given ([61ac08f](https://github.com/rimorin/ministry-mapper-v2/commit/61ac08f7543207e688b5fb0102832a958d42da12))
* show who each name on an assistant share link was taken to be ([5f1bfb4](https://github.com/rimorin/ministry-mapper-v2/commit/5f1bfb4045a6e2f3270db66938c1613e4d838214))

### Bug Fixes

* capitalise My Maps ([75e9a53](https://github.com/rimorin/ministry-mapper-v2/commit/75e9a53fd32526a18cc0ca6e7f88d1f77ed10256))
* give release note labels room around their text ([c7aa49d](https://github.com/rimorin/ministry-mapper-v2/commit/c7aa49d09b7a46f9807750fa96ce72b95b902d2f))
* keep a sidebar section in view while it opens ([0e30608](https://github.com/rimorin/ministry-mapper-v2/commit/0e30608b3fc99d376d5478fe1475043363f1e902))
* keep assistant photos, pairings and link errors intact ([2e82854](https://github.com/rimorin/ministry-mapper-v2/commit/2e82854532751d4c529bdc774077eafab24c0b1d))
* stop the app reloading forever after a deployment ([4300007](https://github.com/rimorin/ministry-mapper-v2/commit/43000071259e515d4e845db957bb682abfdc3a93))

## [2.11.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.10.1...v2.11.0) (2026-11-15)

### Features

* add Mapper Assistant for admins ([e2eac5d](https://github.com/rimorin/ministry-mapper-v2/commit/e2eac5d90a45f8546daaae60feb81292cef9ce0c))
* attach a photo to an assistant question ([6da477d](https://github.com/rimorin/ministry-mapper-v2/commit/6da477d2b802f23fed16ff90c23dffb68c4cae04))
* label the assistant's homes query and merged change functions ([cf74e75](https://github.com/rimorin/ministry-mapper-v2/commit/cf74e752b0f0bf05cfbafbd43f0831b64a037945))
* name and select territories without boundaries on the map view ([e2f79c1](https://github.com/rimorin/ministry-mapper-v2/commit/e2f79c1b00701477c0b1defe4944ecf6e49a9b5f))

### Bug Fixes

* calm and unify motion across the app ([91362ce](https://github.com/rimorin/ministry-mapper-v2/commit/91362ceb6d1233aa587b7bccd5e66c18247ef764))
* fit the publisher map to the screen and match the tries selector ([5fc3ea9](https://github.com/rimorin/ministry-mapper-v2/commit/5fc3ea992ee69792c49170dbbc21f6f5fb8852be))
* leave assistant history to the backend and correct the privacy line ([0ebedb3](https://github.com/rimorin/ministry-mapper-v2/commit/0ebedb3f75e73cb72e12d894c8cc0e918facd997))
* make assistant change cards safer to confirm and undo ([ba5c304](https://github.com/rimorin/ministry-mapper-v2/commit/ba5c3044431c318061fc4603e1fd0cd5895b77d5))
* move the next address button off the map grid ([40b6087](https://github.com/rimorin/ministry-mapper-v2/commit/40b6087ce436b160fbc45ac2d0bb392ca2fa874f))
* tell a disabled account why it cannot sign in ([c0841fd](https://github.com/rimorin/ministry-mapper-v2/commit/c0841fd0cad88d05263d93482a9a6a0412055c09))
* tidy the map screens for publishers and admins ([e4848b0](https://github.com/rimorin/ministry-mapper-v2/commit/e4848b0915e252a03610977a0de9b856976e4640)), closes [#08-101](https://github.com/rimorin/ministry-mapper-v2/issues/08-101)

## [2.10.1](https://github.com/rimorin/ministry-mapper-v2/compare/v2.10.0...v2.10.1) (2026-10-06)

### Bug Fixes

* fit map view and map list to small screens ([0565067](https://github.com/rimorin/ministry-mapper-v2/commit/0565067bcbd1efc78c6bf5f3bd5f6c442fcf5aae))

## [2.10.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.9.4...v2.10.0) (2026-09-30)

### Features

* filter map addresses by status and household type ([5049460](https://github.com/rimorin/ministry-mapper-v2/commit/50494605ba3ffce16561de2aa061ba3e82f19ed7))

### Performance Improvements

* stop lazy-only libraries loading on every page ([858f82f](https://github.com/rimorin/ministry-mapper-v2/commit/858f82f76dc0a8e5050dfe054b02d7d3aab04b44))

## [2.9.4](https://github.com/rimorin/ministry-mapper-v2/compare/v2.9.3...v2.9.4) (2026-09-29)

### Bug Fixes

* stop inviting without a selected user ([5d4f0df](https://github.com/rimorin/ministry-mapper-v2/commit/5d4f0df92e7e54dabd9d8996b2b4628e256879dd))

## [2.9.3](https://github.com/rimorin/ministry-mapper-v2/compare/v2.9.2...v2.9.3) (2026-09-28)

### Bug Fixes

* keep clients on the latest version ([5c83c03](https://github.com/rimorin/ministry-mapper-v2/commit/5c83c0343e60c18e0e57c1ca8eae9e4c09d5a5e3))

## [2.9.2](https://github.com/rimorin/ministry-mapper-v2/compare/v2.9.1...v2.9.2) (2026-09-27)

### Bug Fixes

* resolve frontend sentry issues ([a32954c](https://github.com/rimorin/ministry-mapper-v2/commit/a32954c17673e56015eca436e47027722a2133ac))

## [2.9.1](https://github.com/rimorin/ministry-mapper-v2/compare/v2.9.0...v2.9.1) (2026-09-20)

### Bug Fixes

* give status and feedback colors real theme tokens ([0239447](https://github.com/rimorin/ministry-mapper-v2/commit/02394475b60d1d4eec543d1c8b3f74ef52ca2f5b))
* tell the not-done and not-home counts apart on the map popup ([123999e](https://github.com/rimorin/ministry-mapper-v2/commit/123999e2fc9f727ba7b166afc66005ca41bee351))
* translate hardcoded strings in ui primitives and clean up locales ([5b00f5a](https://github.com/rimorin/ministry-mapper-v2/commit/5b00f5a803239c7cc5fb5ac1dcccc25910198c7f))

## [2.9.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.8.1...v2.9.0) (2026-09-11)

### Features

* follow the theme on the map basemap ([dc450ff](https://github.com/rimorin/ministry-mapper-v2/commit/dc450ffafa52481c31a5f7a42fbd628e0de8ce3b))
* switch territory from the territory header ([3659829](https://github.com/rimorin/ministry-mapper-v2/commit/3659829d33e8d9540bd072bc54478ed7764b9a26))

### Bug Fixes

* add the missing common.workspace translation key ([2a5f30b](https://github.com/rimorin/ministry-mapper-v2/commit/2a5f30b1f937af2b29a48560e70e26b6dcb5c6c5))

## [2.8.1](https://github.com/rimorin/ministry-mapper-v2/compare/v2.8.0...v2.8.1) (2026-09-05)

### Performance Improvements

* lazy-load the toaster and remove dead hook code ([fe88570](https://github.com/rimorin/ministry-mapper-v2/commit/fe88570d46ddd3d3b8ed5b238837b621eb75eb00))

## [2.8.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.7.2...v2.8.0) (2026-08-26)

### Features

* record the core work loop in analytics ([97cdd6d](https://github.com/rimorin/ministry-mapper-v2/commit/97cdd6d041845ddd6d60ffca637d85c6dfdf2db3))

### Bug Fixes

* stop analytics failures reaching the app ([66472be](https://github.com/rimorin/ministry-mapper-v2/commit/66472be425a9865aa024dae00dd6ec7bcd861094))

## [2.7.2](https://github.com/rimorin/ministry-mapper-v2/compare/v2.7.1...v2.7.2) (2026-08-24)

### Bug Fixes

* hold the per-floor counts back until the endgame too ([2f3f989](https://github.com/rimorin/ministry-mapper-v2/commit/2f3f989f726cfe7bfbdad06a87bbdad743e3f7bc))

## [2.7.1](https://github.com/rimorin/ministry-mapper-v2/compare/v2.7.0...v2.7.1) (2026-08-24)

### Bug Fixes

* only offer the next address once a map is near done ([9a52b0d](https://github.com/rimorin/ministry-mapper-v2/commit/9a52b0d97cf26e6290864f1959613282d37ea103))

## [2.7.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.6.1...v2.7.0) (2026-08-24)

### Features

* jump to the next address that still needs a call ([ff9c58f](https://github.com/rimorin/ministry-mapper-v2/commit/ff9c58fbb873e6006f945fa3252a8f1e8ce5a2b4))

### Bug Fixes

* require a household type when adding an address ([6ac4807](https://github.com/rimorin/ministry-mapper-v2/commit/6ac4807879cd90619fbce2f7c58007b3591f8867))
* stop clipping busy cells on single-story maps ([a793694](https://github.com/rimorin/ministry-mapper-v2/commit/a793694490f97752347c6ab96a43374b250ed089))

## [2.6.1](https://github.com/rimorin/ministry-mapper-v2/compare/v2.6.0...v2.6.1) (2026-08-21)

### Bug Fixes

* **ci:** call the Coolify deploy webhook with POST ([92346d0](https://github.com/rimorin/ministry-mapper-v2/commit/92346d00d5e898a91e0bb1105e4165c5613696ff))

## [2.6.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.5.0...v2.6.0) (2026-08-21)

### Features

* capture address coordinates from the device location ([8722e11](https://github.com/rimorin/ministry-mapper-v2/commit/8722e11ddc421cbecfd5b1fa0870962cbc65440d))

### Bug Fixes

* make map markers legible and show which houses still need a call ([db828c5](https://github.com/rimorin/ministry-mapper-v2/commit/db828c5476d84277e90ade412dd3cde0256b48a8))
* rebuild map view markers so their states are readable ([cb5e525](https://github.com/rimorin/ministry-mapper-v2/commit/cb5e525fd65c4998d65f77e4120a8cfd6204efae))
* **release:** declare the changelog preset semantic-release actually needs ([7eece7b](https://github.com/rimorin/ministry-mapper-v2/commit/7eece7b40c9bfee521bfcc62212f5cec736a69cc))

## [2.5.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.4.0...v2.5.0) (2026-08-07)

## [2.4.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.3.0...v2.4.0) (2026-07-26)

## [2.3.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.2.0...v2.3.0) (2026-07-06)

### Features

* add sortable map list (sequence, progress, proximity) ([bf44c23](https://github.com/rimorin/ministry-mapper-v2/commit/bf44c23345c503a2275791a54dfcc3acf43adb9f))

## [2.2.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.1.1...v2.2.0) (2026-06-29)

### Features

* add count badge ([98caca4](https://github.com/rimorin/ministry-mapper-v2/commit/98caca41d0f357fd862c3dfc42e1f504e18afaab))
* show not-done and not-home counts in map list ([0074033](https://github.com/rimorin/ministry-mapper-v2/commit/0074033d0d8a5a7305dce53c9f2782a784f0beac))

### Bug Fixes

* widen map address popover ([dc0792a](https://github.com/rimorin/ministry-mapper-v2/commit/dc0792a633fb58c6005a7822935c9298e7d3cd05))

### Performance Improvements

* drop permanent gpu layer hint on map rows ([3051087](https://github.com/rimorin/ministry-mapper-v2/commit/3051087addb754d9e15285d6fceb0f5673c3625e))
* lighten map and table animations ([59fce4e](https://github.com/rimorin/ministry-mapper-v2/commit/59fce4e36b553d900403a1d2891a14a15b55f7ee))
* reduce timer and network polling frequency ([bac7dbd](https://github.com/rimorin/ministry-mapper-v2/commit/bac7dbdd3780a0e9fc0a9bdad088df6341893173))
* remove backdrop blur on map and table surfaces ([7745206](https://github.com/rimorin/ministry-mapper-v2/commit/7745206d03b22e50b3675cd360d02db702768ee8))
* skip per-cell status animation on mount ([5799edf](https://github.com/rimorin/ministry-mapper-v2/commit/5799edf7880ab8c9368c14104602eb1c65c53b7d))

## [2.1.1](https://github.com/rimorin/ministry-mapper-v2/compare/v2.1.0...v2.1.1) (2026-06-27)

### Bug Fixes

* improve badge size, toggle selection contrast, and header text visibility ([5ca60aa](https://github.com/rimorin/ministry-mapper-v2/commit/5ca60aa48450409bd74845906311c467d30de2d6))

## [2.1.0](https://github.com/rimorin/ministry-mapper-v2/compare/v2.0.2...v2.1.0) (2026-06-27)

### Features

* add cancel button and translate done/cancel in multi-select ([8379551](https://github.com/rimorin/ministry-mapper-v2/commit/83795514b6518d36d76d3e307391b78b2afd76b4))

## [2.0.2](https://github.com/rimorin/ministry-mapper-v2/compare/v2.0.1...v2.0.2) (2026-06-27)

### Bug Fixes

* show backdrop behind nested household selection dialog ([b530f33](https://github.com/rimorin/ministry-mapper-v2/commit/b530f33d5678417fca7621023dcc6a73082b315e))

## [2.0.1](https://github.com/rimorin/ministry-mapper-v2/compare/v2.0.0...v2.0.1) (2026-06-22)

### Bug Fixes

* graceful degradation when IndexedDB is unavailable ([e0b90c1](https://github.com/rimorin/ministry-mapper-v2/commit/e0b90c18e7e494e2a116eccb18366163e6f62b9c))

## [2.0.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.38.0...v2.0.0) (2026-06-21)

### ⚠ BREAKING CHANGES

* UI fully migrated from Bootstrap to shadcn/Tailwind.

### Continuous Integration

* use conventionalcommits preset for semantic-release ([4fa22c5](https://github.com/rimorin/ministry-mapper-v2/commit/4fa22c5592c63046c8ab4c6c4b1128c901d64262))

# [1.38.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.37.0...v1.38.0) (2026-06-21)


### Features

* launchdarkly feature flag implementation ([16723fd](https://github.com/rimorin/ministry-mapper-v2/commit/16723fd24d1433b4c7074d6ec81645020447f876))

# [1.37.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.36.3...v1.37.0) (2026-05-10)


### Bug Fixes

* enforce expired link access control across all entry points ([cd595a2](https://github.com/rimorin/ministry-mapper-v2/commit/cd595a268e5266b06b63374065fc3cf9c69b2caa))
* reset isLoading on fetchData error to prevent stuck loading spinner ([199746e](https://github.com/rimorin/ministry-mapper-v2/commit/199746efe2d4a1e338386346ba52d9c0e39d376b))


### Features

* reduce RTT by fetching map link data via single /link/map endpoint ([0b61187](https://github.com/rimorin/ministry-mapper-v2/commit/0b6118724acec4a8b88a80891030a5a85f4dc676))
* update map sequence handling to use callFunction for batch updates ([a7c084e](https://github.com/rimorin/ministry-mapper-v2/commit/a7c084e47261fa745896af42fbcffb340c45ca64))

## [1.36.3](https://github.com/rimorin/ministry-mapper-v2/compare/v1.36.2...v1.36.3) (2026-05-07)


### Bug Fixes

* show update prompt toast instead of silent auto-reload on SW update ([f78be82](https://github.com/rimorin/ministry-mapper-v2/commit/f78be82a91e624c673ff4e2a77e370442536b017))

## [1.36.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.36.1...v1.36.2) (2026-05-07)


### Bug Fixes

* reload page when service worker updates to prevent stale JS bundles ([bc45d44](https://github.com/rimorin/ministry-mapper-v2/commit/bc45d4448c40db97d49bd69eb40c20ba2396dbfa))

## [1.36.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.36.0...v1.36.1) (2026-05-06)


### Bug Fixes

* centralize PocketBase error handling via runAction ([dade372](https://github.com/rimorin/ministry-mapper-v2/commit/dade3729dda97f4f67fdbe443690bd6bbf96d6de))
* fall back to en on invalid locale tag in date formatters ([9262d5a](https://github.com/rimorin/ministry-mapper-v2/commit/9262d5acd4d5bc454717b4b6b84cd6b8c906618f))
* guard against undefined aggregates ([0794f01](https://github.com/rimorin/ministry-mapper-v2/commit/0794f0196afc992721cd0bb53921d7e49f048245))
* resolve localized map description before assigning to name ([8487989](https://github.com/rimorin/ministry-mapper-v2/commit/8487989309673163c85ab0848edb817d0ff0a3e1))
* skip roles with missing user expand ([8497215](https://github.com/rimorin/ministry-mapper-v2/commit/849721548d41e2f1dda3f8184c3fbbc756d9a33c))

# [1.36.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.35.1...v1.36.0) (2026-05-04)


### Bug Fixes

* improve private table cell layout and badge overflow handling ([e428ea8](https://github.com/rimorin/ministry-mapper-v2/commit/e428ea814dfcd6b06a7e643964e27926355ec578))


### Features

* smart sync - local first add updates ([bd27416](https://github.com/rimorin/ministry-mapper-v2/commit/bd2741641c066e31b3c4f8166aa56feb1a0acfdc))

## [1.35.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.35.0...v1.35.1) (2026-04-26)


### Bug Fixes

* add missing sorting functions for options and territories ([1498871](https://github.com/rimorin/ministry-mapper-v2/commit/14988715cf14a6bd0e8db23d2b0daf6956f1b418))

# [1.35.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.34.6...v1.35.0) (2026-04-20)


### Features

* implement ignoreAbort utility to handle PocketBase auto-cancellation errors ([c144f49](https://github.com/rimorin/ministry-mapper-v2/commit/c144f49bdafd033652311310f8664e381e85a363))
* implement realtime debounce for subscription management ([09bce29](https://github.com/rimorin/ministry-mapper-v2/commit/09bce296b01097fe4fd16af641cfedf8e4b47600))

## [1.34.6](https://github.com/rimorin/ministry-mapper-v2/compare/v1.34.5...v1.34.6) (2026-04-20)


### Bug Fixes

* fluid typography for better responsiveness and accessibility ([f064418](https://github.com/rimorin/ministry-mapper-v2/commit/f06441838b8ceb85b63936707eae45c4d40fdd52))

## [1.34.5](https://github.com/rimorin/ministry-mapper-v2/compare/v1.34.4...v1.34.5) (2026-04-16)


### Bug Fixes

* add preconnect and dns-prefetch links for improved resource loading ([efe55c3](https://github.com/rimorin/ministry-mapper-v2/commit/efe55c3a343b7bac8302740c3b004e4efcbc75b5))
* improve congregation data loading by invoking loadAllCongregationData on selection ([53e4e23](https://github.com/rimorin/ministry-mapper-v2/commit/53e4e23b21aecf4223cb2d31886258af231bbd51))
* wrap TerritoryMapView in Suspense for improved loading experience ([4304e4e](https://github.com/rimorin/ministry-mapper-v2/commit/4304e4e4164f4733ca9df93b93dba1a182484ced))

## [1.34.4](https://github.com/rimorin/ministry-mapper-v2/compare/v1.34.3...v1.34.4) (2026-04-16)


### Bug Fixes

* convert TerritoryContent import to lazy loading for improved performance ([4242dab](https://github.com/rimorin/ministry-mapper-v2/commit/4242dabad9ebaf75693b5ce070b1a6f627848c03))
* enhance congregation data fetching by including options and territories in expand fields ([c965f19](https://github.com/rimorin/ministry-mapper-v2/commit/c965f19908381d92907f020a0b7ffe13c5d9d8cf))
* enhance map link data retrieval by including options_via_congregation in expand fields ([461e46e](https://github.com/rimorin/ministry-mapper-v2/commit/461e46ec6a7227175e44f56149d55761bda1b8dc))

## [1.34.3](https://github.com/rimorin/ministry-mapper-v2/compare/v1.34.2...v1.34.3) (2026-04-15)


### Bug Fixes

* replace Image component with img tag in NotHomeIcon for consistency ([c632a83](https://github.com/rimorin/ministry-mapper-v2/commit/c632a83ac19753046aaafcd19c208f71aec343d4))
* streamline link expiration check in retrieveLinkData for improved clarity ([b805f8f](https://github.com/rimorin/ministry-mapper-v2/commit/b805f8f32054505a461c261d937d20f334177dc5))

## [1.34.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.34.1...v1.34.2) (2026-04-14)


### Bug Fixes

* add batch size to address fetch options for improved performance ([0401baa](https://github.com/rimorin/ministry-mapper-v2/commit/0401baa5668d4b6dd33d9ce61ccb6c8b6d9f5e2a))
* correct formatting in PB_FIELDS for consistency in congregation role data ([2ba8a8b](https://github.com/rimorin/ministry-mapper-v2/commit/2ba8a8b7c830806b66704c5699d6bbc777be15aa))
* refactor theme resolution logic in ThemeMiddleware for clarity and efficiency ([15b3e16](https://github.com/rimorin/ministry-mapper-v2/commit/15b3e163cd7aa4818b1e3aa4e8e49871da0a51e4))
* remove BackendHealthMiddleware and related components for cleanup ([3484ebd](https://github.com/rimorin/ministry-mapper-v2/commit/3484ebd83a7b0233acc37d8ac09a13f3434be743))

## [1.34.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.34.0...v1.34.1) (2026-04-14)


### Bug Fixes

* enhance AddressMarker and MapView components with initial status handling for assignments ([909e975](https://github.com/rimorin/ministry-mapper-v2/commit/909e975c74e735d33d55530dff067ca642feaef5))
* remove unused getDataById mock and refactor congregation data handling in useAdminData ([bfc1468](https://github.com/rimorin/ministry-mapper-v2/commit/bfc1468d03fc769462d180e48c281d5d82fbf87a))
* update assignment filters in AddressMarker and MapView to include expiry date check ([4a0ffea](https://github.com/rimorin/ministry-mapper-v2/commit/4a0ffead507a47f724639fbcf7542e187d7de1f5))
* update map aggregates handling and include additional fields in PB_FIELDS ([e30cf9c](https://github.com/rimorin/ministry-mapper-v2/commit/e30cf9c5e03aa0ed2210dfff7e578c84798e8164))

# [1.34.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.33.2...v1.34.0) (2026-04-13)


### Bug Fixes

* add setHasAnyMaps to useAdminData hook for better map state management ([e3db5d0](https://github.com/rimorin/ministry-mapper-v2/commit/e3db5d091cbf87b15ef34a89affe6ef1b71eae57))
* correct unread message count tracking and map existence check ([9ac8374](https://github.com/rimorin/ministry-mapper-v2/commit/9ac8374680cb8117f172ee0067dacf0fe989ce5b))
* optimize data fetching by using Promise.all in useAdminData hook ([7164dbe](https://github.com/rimorin/ministry-mapper-v2/commit/7164dbe460f1d5cda3ca2d999c1b1eda0784e6b3))
* reduce overscan count in MapListing component for performance optimization ([d4a1032](https://github.com/rimorin/ministry-mapper-v2/commit/d4a1032b1585c5278fa30f968f80b17fe46bd82d))
* removed visibility management ([cf62125](https://github.com/rimorin/ministry-mapper-v2/commit/cf62125173b028de97b26496923b2dc0a11feb1e))
* update announcement messages for clarity and consistency across release notes ([017ac62](https://github.com/rimorin/ministry-mapper-v2/commit/017ac6292e36e2fd56dd8aa131177a4926696e6c))
* update map fetching to use paginated list and adjust response handling ([4f68c28](https://github.com/rimorin/ministry-mapper-v2/commit/4f68c2819d1b78e37bbf4e536f14af51b72de874))
* update PB_FIELDS to include additional address options in fetchAddressData ([778a48e](https://github.com/rimorin/ministry-mapper-v2/commit/778a48e6824368801f19463b54d7180e6ee41db3))
* update territory coordinates handling in Admin component ([9490abe](https://github.com/rimorin/ministry-mapper-v2/commit/9490abe591312c57f8ee07e14180a3827aae511a))


### Features

* add LanguageBtn component and fix dark mode SVG filter ([86c44c3](https://github.com/rimorin/ministry-mapper-v2/commit/86c44c39acc53f1d676cd1b43dc2f2d6f6e6984a))
* add release history button next to theme toggle ([998182e](https://github.com/rimorin/ministry-mapper-v2/commit/998182eadcbd27f2bfbaceb237d426d21a8bf9ee))

## [1.33.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.33.1...v1.33.2) (2026-04-10)


### Bug Fixes

* add created_by and source fields to address creation and extract userName from policy ([e0b1af9](https://github.com/rimorin/ministry-mapper-v2/commit/e0b1af9188972d298b2a7842e201d0dfa88e98a2))

## [1.33.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.33.0...v1.33.1) (2026-04-09)


### Bug Fixes

* add missing territoryId for address creation modal ([4642b5b](https://github.com/rimorin/ministry-mapper-v2/commit/4642b5b9f625e7b48273e3b6a0cfd703895e5353))

# [1.33.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.32.6...v1.33.0) (2026-04-08)


### Bug Fixes

* adjust image styling in ReleaseNotesModal for better visibility ([bb983b5](https://github.com/rimorin/ministry-mapper-v2/commit/bb983b581f769fcf9e2fcb0571620ec0a01da2e6))


### Features

* add address on the fly for single story maps ([08a587b](https://github.com/rimorin/ministry-mapper-v2/commit/08a587bb0b507d6c862b7eef6c0125eee9d9fbfa))
* enhance release notes structure and rendering for better user experience ([b563e4d](https://github.com/rimorin/ministry-mapper-v2/commit/b563e4d7e0c59027336d3d4d3a653113a84f00f5))
* implement localized release notes ([fc44781](https://github.com/rimorin/ministry-mapper-v2/commit/fc447812ee4e21434bcdc37747c7d6d9a06cd9c1))

## [1.32.6](https://github.com/rimorin/ministry-mapper-v2/compare/v1.32.5...v1.32.6) (2026-04-06)


### Bug Fixes

* add preconnect and dns-prefetch links for improved performance ([631b0c4](https://github.com/rimorin/ministry-mapper-v2/commit/631b0c4ad45b25b04c2a982f52a49af92f37dd3b))
* add skipTotal option to getList in getPaginatedList function ([d9e8670](https://github.com/rimorin/ministry-mapper-v2/commit/d9e867012835a6839d126dd8a6ed6f20a2242ec0))
* conditionally include TurboConsole plugin based on production environment ([e341ad2](https://github.com/rimorin/ministry-mapper-v2/commit/e341ad25edeb82cf8efbf5c5aede07085973b339))
* handle non-JSON response in useReleaseNotes hook ([f35c995](https://github.com/rimorin/ministry-mapper-v2/commit/f35c99521b0388b13cd287e13cee889e46b21e8e))
* optimize fetchCongregationData to retrieve options and territories in parallel ([f0e7dac](https://github.com/rimorin/ministry-mapper-v2/commit/f0e7dacb9ececf1c31e4300b6a9e51154c517ddb))


### Performance Improvements

* defer vendor-mapping and vendor-ui chunks via lazy loading ([ead3067](https://github.com/rimorin/ministry-mapper-v2/commit/ead3067e2348a7ebcd2260b01f8cd9cd7de617f7))
* stabilise context values to prevent spurious re-renders ([d85ce1a](https://github.com/rimorin/ministry-mapper-v2/commit/d85ce1a65bed16d78801f0d3781e373ae3679581))

## [1.32.5](https://github.com/rimorin/ministry-mapper-v2/compare/v1.32.4...v1.32.5) (2026-04-05)


### Bug Fixes

* eliminate loader flashing and animation reset on initial load ([8047743](https://github.com/rimorin/ministry-mapper-v2/commit/8047743279fdd0e6d232f65dc7c03a62b3a0158c))
* race condition of batch for slow connection or dropouts ([b9161d3](https://github.com/rimorin/ministry-mapper-v2/commit/b9161d3ab018c2d89907309301607008bb005b03))

## [1.32.4](https://github.com/rimorin/ministry-mapper-v2/compare/v1.32.3...v1.32.4) (2026-04-04)


### Bug Fixes

* enhance version check to handle non-JSON responses and improve error handling ([9ed931a](https://github.com/rimorin/ministry-mapper-v2/commit/9ed931afa7249cb772acb34e11800201490ab01d))
* implement withRetry function for async operations with exponential backoff and jitter ([ba2c2f7](https://github.com/rimorin/ministry-mapper-v2/commit/ba2c2f7230379a4855649b72852ac59d911d033e))
* improve test setup by stubbing global fetch and ensuring cleanup ([c4a7283](https://github.com/rimorin/ministry-mapper-v2/commit/c4a728342fd337500dee51ba2f09804aafa10047))
* issue on disconnecting SSE logic ([e968b80](https://github.com/rimorin/ministry-mapper-v2/commit/e968b80e3503f8f9632ac8467bd5a7c5c903624f))
* refactor UpdateUnitStatus to use createBatch for atomic operations ([447eea8](https://github.com/rimorin/ministry-mapper-v2/commit/447eea8edb586666caf5a28ffb1898ea2ab364ae))

## [1.32.3](https://github.com/rimorin/ministry-mapper-v2/compare/v1.32.2...v1.32.3) (2026-04-03)


### Bug Fixes

* add service worker to kill SW and handle stale versions ([299bbd5](https://github.com/rimorin/ministry-mapper-v2/commit/299bbd50332ae83f427d28e60ff46d2cc1b49b7d))

## [1.32.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.32.1...v1.32.2) (2026-04-01)


### Bug Fixes

* add announcement type to release notes and update translations ([c4cd2ef](https://github.com/rimorin/ministry-mapper-v2/commit/c4cd2ef61f9b91fa10f83f186e511895fa5df411))
* add backend health middleware with offline handling and translations ([d309dd1](https://github.com/rimorin/ministry-mapper-v2/commit/d309dd11730f7312e8e04564613cd3a005cf1faf))
* add PWA middleware and unsupported access handling with translations ([593e439](https://github.com/rimorin/ministry-mapper-v2/commit/593e439694e4ddd91a29f1a6e555142850075d99))
* optimize parallel processing of address options deletion and creation ([85f3ad4](https://github.com/rimorin/ministry-mapper-v2/commit/85f3ad4c8d4935619a0bf9f441b7fb7938309e9b))

## [1.32.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.32.0...v1.32.1) (2026-04-01)


### Bug Fixes

* include notice in release notes parsing condition ([1ae4b49](https://github.com/rimorin/ministry-mapper-v2/commit/1ae4b490d3aaa6b5bf9ade5b400843506e92f36a))

# [1.32.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.31.0...v1.32.0) (2026-03-31)


### Features

* address options table migration ([8fcc7dd](https://github.com/rimorin/ministry-mapper-v2/commit/8fcc7dd93a5a81d52f8642da6eb94aff2a0dd331))

# [1.31.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.30.0...v1.31.0) (2026-03-30)


### Features

* enhance assignment messaging with personalized greetings and expiry formatting ([b019619](https://github.com/rimorin/ministry-mapper-v2/commit/b019619f0a4b1fc8b3c435d36c91f53ec88f869d))
* integrate Umami analytics tracking across various components ([295de70](https://github.com/rimorin/ministry-mapper-v2/commit/295de70d01ef51ffad73f70698e9217102afad55))

# [1.30.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.29.0...v1.30.0) (2026-03-26)


### Bug Fixes

* remove unnecessary emailVisibility field from signup form data ([1a156b5](https://github.com/rimorin/ministry-mapper-v2/commit/1a156b5c7eef6602401a5d8ab0bbfe9792359fe3))


### Features

* add congregation report generation feature with translations and UI integration ([0fb3d28](https://github.com/rimorin/ministry-mapper-v2/commit/0fb3d2883a7ecf619bf924c5f7e37299caf6bcc3))
* implement scroll persistence for map listing ([7c15844](https://github.com/rimorin/ministry-mapper-v2/commit/7c15844171d229c5083b4cdae508ebea5412df65))
* update release notes for 2026-03-27 with new features and improvements ([d7b4a40](https://github.com/rimorin/ministry-mapper-v2/commit/d7b4a40bcd22b699e5b11cd79768b6e37292852d))
* update report generation messages to include activity duration ([1ddc674](https://github.com/rimorin/ministry-mapper-v2/commit/1ddc674e414f03d3f5af7618f99545553478cbea))

# [1.29.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.28.0...v1.29.0) (2026-03-10)


### Features

* add marker guide legend to map view and update translations ([1ae0652](https://github.com/rimorin/ministry-mapper-v2/commit/1ae0652a5d65d7e7e83ad63027df586db698a9c2))

# [1.28.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.27.0...v1.28.0) (2026-03-02)


### Bug Fixes

* show version display in staging environment ([9e62ea5](https://github.com/rimorin/ministry-mapper-v2/commit/9e62ea544a33124c4eceec4731bfdcbfb54554bf))


### Features

* implement release notes feature with context and modal display ([c646884](https://github.com/rimorin/ministry-mapper-v2/commit/c64688458e60ef03bea49ebbcd2bed4599d4fdfb))

# [1.27.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.26.0...v1.27.0) (2026-02-19)


### Bug Fixes

* add territory code existence check and warning notification ([deb3652](https://github.com/rimorin/ministry-mapper-v2/commit/deb36525ac60efe8f8a6039b475136dbfd14ead2))


### Features

* add fields parameter to role and territory checks ([7652886](https://github.com/rimorin/ministry-mapper-v2/commit/7652886ab3ce2a8808120d788004b484fb6ec7fb))

# [1.26.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.25.1...v1.26.0) (2026-02-13)


### Features

* improved version notification ([718cb99](https://github.com/rimorin/ministry-mapper-v2/commit/718cb996498fd37ae4156ef629888988bae92d25))

## [1.25.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.25.0...v1.25.1) (2026-02-11)


### Performance Improvements

* sentry bundle optimizations ([d4cfa0c](https://github.com/rimorin/ministry-mapper-v2/commit/d4cfa0ce432367cf3d8d70b14ca932fe31686b53))

# [1.25.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.24.1...v1.25.0) (2026-02-08)


### Bug Fixes

* verification module styling ([c55e8dc](https://github.com/rimorin/ministry-mapper-v2/commit/c55e8dc44600d705bf1a40a2e854e738d8b10260))


### Features

* add territory polygon implementation and overall leaflet map improvements ([016afb0](https://github.com/rimorin/ministry-mapper-v2/commit/016afb020c9cfb544701d04d1b271cd34c2d78c6))

## [1.24.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.24.0...v1.24.1) (2026-01-31)


### Bug Fixes

* add fields for users and maps sequence ([b91418f](https://github.com/rimorin/ministry-mapper-v2/commit/b91418f5d63dec0148e4ea91123e6b91f760b662))

# [1.24.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.23.0...v1.24.0) (2026-01-16)


### Features

* improve sequence implementation ([11ba897](https://github.com/rimorin/ministry-mapper-v2/commit/11ba897d943dca66d5aa916361a9efd6f30002ab))

# [1.23.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.22.0...v1.23.0) (2026-01-07)


### Features

* implement live location tracking ([ecfba90](https://github.com/rimorin/ministry-mapper-v2/commit/ecfba90289a2ec8159f6dd685545e337ae6c10b8))

# [1.22.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.21.0...v1.22.0) (2026-01-06)


### Features

* add Getting Started guide with step-by-step instructions and related translations ([ad67856](https://github.com/rimorin/ministry-mapper-v2/commit/ad67856d0066f87795cb5b6eb4f5631b6be8666a))
* add Spanish language support with translation file and language option ([66d2911](https://github.com/rimorin/ministry-mapper-v2/commit/66d291101828336263952dd42079bc05b04652b9))
* enhance Getting Started component with step completion and locking logic ([3c978fb](https://github.com/rimorin/ministry-mapper-v2/commit/3c978fb6be4d122c37459dcf07a845040e9f6fe4))

# [1.21.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.20.0...v1.21.0) (2026-01-01)


### Features

* add error boundary component and related hooks for improved error handling ([ca6fba3](https://github.com/rimorin/ministry-mapper-v2/commit/ca6fba363e67ccfae9978ab0540bf110c0058c55))
* implement confirmation dialogs for delete and reset actions ([bc60b68](https://github.com/rimorin/ministry-mapper-v2/commit/bc60b682c8ef9467fa09659dcf518cfcce08e289))

# [1.20.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.19.0...v1.20.0) (2025-12-31)


### Features

* add network status banner and related hooks for online/offline detection ([a66a4ab](https://github.com/rimorin/ministry-mapper-v2/commit/a66a4aba9d94e68ff7bdab4cb18572f403eff652))

# [1.19.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.18.0...v1.19.0) (2025-12-29)


### Bug Fixes

* streamline link expiration handling in Map component ([ae41933](https://github.com/rimorin/ministry-mapper-v2/commit/ae419338549953b3226285444de04ca0becd36d6))


### Features

* add StaticPageCard component for displaying static content with optional logo ([3b60d9d](https://github.com/rimorin/ministry-mapper-v2/commit/3b60d9df0c8d872b916e7cfb0ab7fa6f0fc47ddf))
* implement lazy loading for translations ([0d623ce](https://github.com/rimorin/ministry-mapper-v2/commit/0d623cea0418f2b5171e998a09c7252a1146b29a))

# [1.18.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.17.0...v1.18.0) (2025-12-19)


### Features

* improve UX for cong options module ([207c06c](https://github.com/rimorin/ministry-mapper-v2/commit/207c06c1ce364535a43f356b1642237bdffca9b0))

# [1.17.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.16.2...v1.17.0) (2025-12-05)


### Features

* implement territory map sequence dnd UI ([8148639](https://github.com/rimorin/ministry-mapper-v2/commit/8148639cbf39affb68e80f5c1853406b815b33a6))

## [1.16.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.16.1...v1.16.2) (2025-11-24)


### Bug Fixes

* realtime listener unsub logic ([88e3e56](https://github.com/rimorin/ministry-mapper-v2/commit/88e3e56cb43e3769fd1997e3dda0e7009af0a545))

## [1.16.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.16.0...v1.16.1) (2025-11-22)


### Bug Fixes

* handle failed dynamic imports on new deployments ([d8218e4](https://github.com/rimorin/ministry-mapper-v2/commit/d8218e46b10b11406681bb0f19c27373f05bf2fc))

# [1.16.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.15.0...v1.16.0) (2025-11-20)


### Features

* enhancement on endpoint rules ([b428f17](https://github.com/rimorin/ministry-mapper-v2/commit/b428f1721a5e985d451166cd0eae1ba85d7523f4))

# [1.15.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.14.0...v1.15.0) (2025-11-17)


### Bug Fixes

* improve address dropdown direction logic ([cecb815](https://github.com/rimorin/ministry-mapper-v2/commit/cecb815e6fb31665f28d59620869a2aa3683b253))


### Features

* migration to leaflet mapping library ([89adff3](https://github.com/rimorin/ministry-mapper-v2/commit/89adff32522aa6e8fd09593cfd4bed92b2ace16f))

# [1.14.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.13.0...v1.14.0) (2025-10-31)


### Bug Fixes

* mismatch of territory change message ([3a5a3c2](https://github.com/rimorin/ministry-mapper-v2/commit/3a5a3c23b9e1a7ed845c2e0d17da232c234a6998))
* missing dark mode for pinned messages ([9d7a3ce](https://github.com/rimorin/ministry-mapper-v2/commit/9d7a3ce068424a1f8d103032243c9d74cb9c41e9))
* prevent service worker from serving HTML for missing chunks ([911d76f](https://github.com/rimorin/ministry-mapper-v2/commit/911d76fddf78d7aad6ecdfe9da1c45908c98a63a))


### Features

* add back button during otp ([a8f3b8a](https://github.com/rimorin/ministry-mapper-v2/commit/a8f3b8a1061e00b6e6cbcc7ba2b2c03cab5e0fee))

# [1.13.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.12.1...v1.13.0) (2025-10-30)


### Bug Fixes

* handle validation errors ([35aafa1](https://github.com/rimorin/ministry-mapper-v2/commit/35aafa182b61ec5705fdeddbd82c40464eeec143))


### Features

* implement toast notification ([d5611fa](https://github.com/rimorin/ministry-mapper-v2/commit/d5611fa2ad3734bc71acb0681bdbad91fa07ff5a))

## [1.12.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.12.0...v1.12.1) (2025-10-27)


### Bug Fixes

* increase overscanCount to render more items at list edges ([1bdd7af](https://github.com/rimorin/ministry-mapper-v2/commit/1bdd7afe14231a48d194d070185eccd53e017352))

# [1.12.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.11.2...v1.12.0) (2025-10-24)


### Features

* google maps new places api migration ([492ed39](https://github.com/rimorin/ministry-mapper-v2/commit/492ed398480155df213d727e51db45359c59043e))

## [1.11.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.11.1...v1.11.2) (2025-10-22)


### Bug Fixes

* handle invite query for oauth users ([5aef92e](https://github.com/rimorin/ministry-mapper-v2/commit/5aef92ea77829a55ed4747120a750734b5e1156c))
* missing dark mode settings for speed dial, quick link and placeholder ([6d8eba3](https://github.com/rimorin/ministry-mapper-v2/commit/6d8eba32f2b1994fe2ddf1a447f89fe1696ca7c5))

## [1.11.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.11.0...v1.11.1) (2025-10-22)


### Bug Fixes

* floating label in dark mode ([58799db](https://github.com/rimorin/ministry-mapper-v2/commit/58799dbfd5286f59479ea58e038a8b2ca68add5c))
* missing theme toggle in frontpage ([1380e58](https://github.com/rimorin/ministry-mapper-v2/commit/1380e581c74128acc68bbbe9c0998906ba5be4e3))

# [1.11.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.10.0...v1.11.0) (2025-10-21)


### Bug Fixes

* disable auto complete for various inputs ([4908a9d](https://github.com/rimorin/ministry-mapper-v2/commit/4908a9d74c7f5aff549df064a1acd7ef19464cab))


### Features

* implement dark mode ([6fc86be](https://github.com/rimorin/ministry-mapper-v2/commit/6fc86bee0a91a2cbdf736b475a6ba0362fc65c7f))

# [1.10.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.9.3...v1.10.0) (2025-10-17)


### Features

* implement google oauth ([603f363](https://github.com/rimorin/ministry-mapper-v2/commit/603f3633f87135b01b5a4cc2654d504959e42ab9))

## [1.9.3](https://github.com/rimorin/ministry-mapper-v2/compare/v1.9.2...v1.9.3) (2025-10-14)


### Bug Fixes

* improve branding element for oauth verification ([bf7aace](https://github.com/rimorin/ministry-mapper-v2/commit/bf7aace8d5f05d23e1223309ec766ca959b27153))

## [1.9.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.9.1...v1.9.2) (2025-10-05)


### Bug Fixes

* dropdown btn alignment for small/large devices ([6d86821](https://github.com/rimorin/ministry-mapper-v2/commit/6d868219ad3291891c49aef7e91ab5a1c00d1f24))

## [1.9.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.9.0...v1.9.1) (2025-10-02)


### Bug Fixes

* address code deletion issue ([e7708d9](https://github.com/rimorin/ministry-mapper-v2/commit/e7708d9103f9ec333d42fab6beef50a1f7a74d1a))

# [1.9.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.8.3...v1.9.0) (2025-10-02)


### Bug Fixes

* address dropdown direction ([70a7358](https://github.com/rimorin/ministry-mapper-v2/commit/70a7358d5d45312874cd3c4da136ad0b68237e0b))


### Features

* implement drag and drop sequence module ([3d6e8c7](https://github.com/rimorin/ministry-mapper-v2/commit/3d6e8c7da2276b38f3d9197c4d39982f6c8e364d))

## [1.8.3](https://github.com/rimorin/ministry-mapper-v2/compare/v1.8.2...v1.8.3) (2025-09-30)


### Bug Fixes

* dup invite ([ca3e08f](https://github.com/rimorin/ministry-mapper-v2/commit/ca3e08fa607917cbdb7480fd8813dd2703518674))

## [1.8.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.8.1...v1.8.2) (2025-09-24)


### Bug Fixes

* pwa caching strategies ([de2b410](https://github.com/rimorin/ministry-mapper-v2/commit/de2b410d56bd54ad8385f21b419bae49a441048d))

## [1.8.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.8.0...v1.8.1) (2025-09-24)


### Bug Fixes

* pwa configuration for caching ([7ece233](https://github.com/rimorin/ministry-mapper-v2/commit/7ece2338b13989728118baedf6b3b7bc5b4ecc76))

# [1.8.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.7.1...v1.8.0) (2025-09-24)


### Features

* pwa implementation ([e14b1ec](https://github.com/rimorin/ministry-mapper-v2/commit/e14b1ec36b466f8f088ebd77994d776b82edebc4))

## [1.7.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.7.0...v1.7.1) (2025-09-15)


### Bug Fixes

* undefined linkId when generating QL ([e03cd45](https://github.com/rimorin/ministry-mapper-v2/commit/e03cd45e249860b3a1f952d71f51018eec75d1b9))

# [1.7.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.6.1...v1.7.0) (2025-09-12)


### Features

* implement virtual listing for better performance ([d393dfe](https://github.com/rimorin/ministry-mapper-v2/commit/d393dfedc44ba685c6cc70dd878cfc86a664b046))

## [1.6.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.6.0...v1.6.1) (2025-09-08)


### Performance Improvements

* improve add query by removing expand ([fd8f40d](https://github.com/rimorin/ministry-mapper-v2/commit/fd8f40d29e60796d118bdd8798900824b2f1a931))

# [1.6.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.5.3...v1.6.0) (2025-09-07)


### Features

* implement terrtory quick link feature ([#54](https://github.com/rimorin/ministry-mapper-v2/issues/54)) ([d722ea5](https://github.com/rimorin/ministry-mapper-v2/commit/d722ea56f7df006bb10f3f25ab85b27d80c5648e))

## [1.5.3](https://github.com/rimorin/ministry-mapper-v2/compare/v1.5.2...v1.5.3) (2025-09-05)


### Bug Fixes

* broken gmaps rendering for empty add coordinates ([#57](https://github.com/rimorin/ministry-mapper-v2/issues/57)) ([1070d39](https://github.com/rimorin/ministry-mapper-v2/commit/1070d3970b0e21a186d0babebf7feab2519a76c1))

## [1.5.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.5.1...v1.5.2) (2025-09-03)


### Bug Fixes

* unable to retrieve dnc time in update modal ([#56](https://github.com/rimorin/ministry-mapper-v2/issues/56)) ([578f9dc](https://github.com/rimorin/ministry-mapper-v2/commit/578f9dcb903cd4dd616b18ad776b6f9f8bb5dac8))

## [1.5.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.5.0...v1.5.1) (2025-07-31)


### Bug Fixes

* callback dep with territory update ([#52](https://github.com/rimorin/ministry-mapper-v2/issues/52)) ([fdfd7c9](https://github.com/rimorin/ministry-mapper-v2/commit/fdfd7c9c8c177f6bfee0ea2863104f468d9b45c0))

# [1.5.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.4.5...v1.5.0) (2025-07-21)


### Features

* add node 22+ requirement to engine ([#51](https://github.com/rimorin/ministry-mapper-v2/issues/51)) ([e5af173](https://github.com/rimorin/ministry-mapper-v2/commit/e5af1730881c9566afb1712ac4e214ddffcd0f0d))

## [1.4.5](https://github.com/rimorin/ministry-mapper-v2/compare/v1.4.4...v1.4.5) (2025-05-31)


### Bug Fixes

* useCallback dep for manage users ([4898abc](https://github.com/rimorin/ministry-mapper-v2/commit/4898abcca9a20c155e30bf5aceaf8f6ab41c585e))

## [1.4.4](https://github.com/rimorin/ministry-mapper-v2/compare/v1.4.3...v1.4.4) (2025-05-26)


### Bug Fixes

* house no update not working ([c28e008](https://github.com/rimorin/ministry-mapper-v2/commit/c28e00832f28bcfeaa98debb6184843fcc9ea6c8))

## [1.4.3](https://github.com/rimorin/ministry-mapper-v2/compare/v1.4.2...v1.4.3) (2025-05-22)


### Performance Improvements

* implement memo components ([#50](https://github.com/rimorin/ministry-mapper-v2/issues/50)) ([ead286f](https://github.com/rimorin/ministry-mapper-v2/commit/ead286fa792be4aeab3496f2732e8a85ec859576))

## [1.4.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.4.1...v1.4.2) (2025-05-14)


### Bug Fixes

* update unit no modal attributes ([2391a4f](https://github.com/rimorin/ministry-mapper-v2/commit/2391a4f5b0a996f62d944214ee74cc4d63e809b5))

## [1.4.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.4.0...v1.4.1) (2025-04-28)


### Bug Fixes

* i18n translation issue ([d8afdae](https://github.com/rimorin/ministry-mapper-v2/commit/d8afdae138bdc2fd5a6f4c12ee3d44da21cc2262))

# [1.4.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.3.3...v1.4.0) (2025-04-28)


### Features

* implement i18n internationalization ([#46](https://github.com/rimorin/ministry-mapper-v2/issues/46)) ([8d82ff1](https://github.com/rimorin/ministry-mapper-v2/commit/8d82ff1a15641a5a092532893b3ee46f14010ccf))

## [1.3.3](https://github.com/rimorin/ministry-mapper-v2/compare/v1.3.2...v1.3.3) (2025-04-14)


### Bug Fixes

* useEffects and react components ([#45](https://github.com/rimorin/ministry-mapper-v2/issues/45)) ([1d74750](https://github.com/rimorin/ministry-mapper-v2/commit/1d747509a4fa824a428bb6a29d18ec12ec1ad6f8))

## [1.3.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.3.1...v1.3.2) (2025-04-12)


### Bug Fixes

* ignore pb cancellation error ([#43](https://github.com/rimorin/ministry-mapper-v2/issues/43)) ([247bf99](https://github.com/rimorin/ministry-mapper-v2/commit/247bf9956bf856291899696ed47695e4e03c5343))

## [1.3.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.3.0...v1.3.1) (2025-04-12)


### Bug Fixes

* optimise realtime subscriptions request cancellations ([#42](https://github.com/rimorin/ministry-mapper-v2/issues/42)) ([1b5f9d0](https://github.com/rimorin/ministry-mapper-v2/commit/1b5f9d01d944306181b106948cc7732778a46d35))

# [1.3.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.2.2...v1.3.0) (2025-04-11)


### Features

* sentry migration ([#40](https://github.com/rimorin/ministry-mapper-v2/issues/40)) ([87bb411](https://github.com/rimorin/ministry-mapper-v2/commit/87bb4115583e19cf532352015a2940c887e4f9fa))

## [1.2.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.2.1...v1.2.2) (2025-04-10)


### Bug Fixes

* allow for parentheses when updating territory code ([#37](https://github.com/rimorin/ministry-mapper-v2/issues/37)) ([3bc174d](https://github.com/rimorin/ministry-mapper-v2/commit/3bc174d2252e09d868ec04f5f76ebec2d76e8361))
* bump again ([60c4d0e](https://github.com/rimorin/ministry-mapper-v2/commit/60c4d0ec075e6749c104daff54f98e012d14b312))
* version fix ([3acffda](https://github.com/rimorin/ministry-mapper-v2/commit/3acffda50065dc5fa46ee2883dffe60e70a7591c))

## [1.2.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.2.1...v1.2.2) (2025-04-10)


### Bug Fixes

* allow for parentheses when updating territory code ([#37](https://github.com/rimorin/ministry-mapper-v2/issues/37)) ([3bc174d](https://github.com/rimorin/ministry-mapper-v2/commit/3bc174d2252e09d868ec04f5f76ebec2d76e8361))
* version fix ([3acffda](https://github.com/rimorin/ministry-mapper-v2/commit/3acffda50065dc5fa46ee2883dffe60e70a7591c))

## [1.2.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.2.1...v1.2.2) (2025-04-10)


### Bug Fixes

* allow for parentheses when updating territory code ([#37](https://github.com/rimorin/ministry-mapper-v2/issues/37)) ([3bc174d](https://github.com/rimorin/ministry-mapper-v2/commit/3bc174d2252e09d868ec04f5f76ebec2d76e8361))

## [1.2.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.2.1...v1.2.2) (2025-04-10)


### Bug Fixes

* allow for parentheses when updating territory code ([#37](https://github.com/rimorin/ministry-mapper-v2/issues/37)) ([3bc174d](https://github.com/rimorin/ministry-mapper-v2/commit/3bc174d2252e09d868ec04f5f76ebec2d76e8361))

## [1.2.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.2.1...v1.2.2) (2025-03-23)


### Bug Fixes

* allow for parentheses when updating territory code ([#37](https://github.com/rimorin/ministry-mapper-v2/issues/37)) ([3bc174d](https://github.com/rimorin/ministry-mapper-v2/commit/3bc174d2252e09d868ec04f5f76ebec2d76e8361))

## [1.2.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.2.0...v1.2.1) (2025-02-22)


### Bug Fixes

* adjust cam control settings ([b639651](https://github.com/rimorin/ministry-mapper-v2/commit/b639651b0df77ea8cf458fa022ba1240e3b8d8c5))
* adjust visibility effects ([c82bbfb](https://github.com/rimorin/ministry-mapper-v2/commit/c82bbfb6d79a7a5bba8c9a049bb3cdecb5b779b9))

# [1.2.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.1.5...v1.2.0) (2025-02-17)


### Features

* implement map view for admin page ([837aca0](https://github.com/rimorin/ministry-mapper-v2/commit/837aca054bcdcee7afa613c351cc0a70db2bb857))

## [1.1.5](https://github.com/rimorin/ministry-mapper-v2/compare/v1.1.4...v1.1.5) (2025-02-13)


### Bug Fixes

* missing useVisibilityChange function in map page ([bd70512](https://github.com/rimorin/ministry-mapper-v2/commit/bd70512f5031e41246e479cbc35492e2c6adcccc))

## [1.1.4](https://github.com/rimorin/ministry-mapper-v2/compare/v1.1.3...v1.1.4) (2025-02-12)


### Bug Fixes

* implement browser visibility check to refresh page ([dfd5272](https://github.com/rimorin/ministry-mapper-v2/commit/dfd52727ec5b579e7bd0262280e30711ca60cbcb))

## [1.1.3](https://github.com/rimorin/ministry-mapper-v2/compare/v1.1.2...v1.1.3) (2025-02-04)


### Bug Fixes

* allow deletion of floor if there are more than one floor ([28e47f4](https://github.com/rimorin/ministry-mapper-v2/commit/28e47f439fff432ca8a739f3204061d78b7a49a7))

## [1.1.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.1.1...v1.1.2) (2025-01-31)


### Bug Fixes

* ensure sequence format when creating new maps ([89d791f](https://github.com/rimorin/ministry-mapper-v2/commit/89d791f61b1b886640d4816c5701e10a56df7cef))
* redirect to signin page when token is no longer valid ([6122a5b](https://github.com/rimorin/ministry-mapper-v2/commit/6122a5b310b02686193ccbc1e17662f1906208dc))

## [1.1.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.1.0...v1.1.1) (2025-01-30)


### Bug Fixes

* handle error with paste permission is not granted ([bc25dbc](https://github.com/rimorin/ministry-mapper-v2/commit/bc25dbc2ae02935d8c5b7b794f8d7bac9f18d888))
* improve pb subscription cancellation calls ([28fa170](https://github.com/rimorin/ministry-mapper-v2/commit/28fa1702f1b9f5105748d90704b462ca6d30af3a))

# [1.1.0](https://github.com/rimorin/ministry-mapper-v2/compare/v1.0.4...v1.1.0) (2025-01-28)


### Features

* migrate to wouter to reduce bundle size ([797088f](https://github.com/rimorin/ministry-mapper-v2/commit/797088f4e0556be0f1259f7b47f83b19bdc35eda))

## [1.0.4](https://github.com/rimorin/ministry-mapper-v2/compare/v1.0.3...v1.0.4) (2025-01-22)


### Bug Fixes

* ignore cancel share exception ([139dcfb](https://github.com/rimorin/ministry-mapper-v2/commit/139dcfba862e1ade456b7a42bb7d48c21386f7c3))

## [1.0.3](https://github.com/rimorin/ministry-mapper-v2/compare/v1.0.2...v1.0.3) (2025-01-17)


### Bug Fixes

* adjust assignment logic and improve test assignment using utc tz ([aa85428](https://github.com/rimorin/ministry-mapper-v2/commit/aa85428b4c7339af77d0fef13b47a087b0028761))

## [1.0.2](https://github.com/rimorin/ministry-mapper-v2/compare/v1.0.1...v1.0.2) (2025-01-17)


### Bug Fixes

* lowercase and trim email during sign in ([9354dc0](https://github.com/rimorin/ministry-mapper-v2/commit/9354dc07423aac3427931801607ac65195c04b12))
* optimised fields in queries ([b6d6c9a](https://github.com/rimorin/ministry-mapper-v2/commit/b6d6c9a1b9d134ae7c75f137b1ea345db2b20a76))

## [1.0.1](https://github.com/rimorin/ministry-mapper-v2/compare/v1.0.0...v1.0.1) (2025-01-14)


### Bug Fixes

* optimised address fetching logic ([15ef977](https://github.com/rimorin/ministry-mapper-v2/commit/15ef977a50aecfb594b73899bcdb04add7c1347a))

# 1.0.0 (2025-01-13)


### Bug Fixes

* address issue where assignment expiry date does not match congregation setting ([6b0eb14](https://github.com/rimorin/ministry-mapper-v2/commit/6b0eb147be186e832ce088ef81e82998acec33f5))
* remove apple maps redirection for open maps ([e7646b8](https://github.com/rimorin/ministry-mapper-v2/commit/e7646b89160e78dd9f7e83b5b24e963e75987ae1))


### Features

* first ministry mapper v2 commits ([306d7ef](https://github.com/rimorin/ministry-mapper-v2/commit/306d7ef76263f74a2aa8ac77442fcbcc756ba659))
