// pinus-ui-kit: a shadcn-style DOM UI kit for userscripts and extensions.
// Nothing here runs on import: every export is a function, a type or a constant.

export { configureKit, getKitConfig, kitString, text, type KitConfig, type KitStrings, type Label, type IconFactory } from './core/config';
export { css, renderCss, PREFIX_PLACEHOLDER, type CSSRules, type CSSProperties } from './core/css';
export { el, svgEl, SVG_NS, isElement, isTag, type Child } from './core/dom';
export { kitIcon, builtinIcon, KIT_ICONS, type IconName } from './core/icons';
export { defineStyles, useStyles, joinStyles, type StyleDef } from './core/registry';
export { cx, uid, resolveContent, contentNodes, deepActiveElement, prefersReducedMotion, type Content } from './core/utils';
export { lightDomCss } from './core/lightCss';

export { kitStyles, lightDomKitStyles, CLASSIC_STYLES, CORE_STYLES } from './styles';
export { kitThemeTokens, kitDarkTokens, kitIconTokens, KIT_FONT, type KitTheme } from './tokens';
export { getKitRoot, getKitHost, mountKitStyles, addKitStyles, portal, setKitTheme, setKitAccent, kitRootId, type RootTheme } from './root';
export { ensureKit, kitScope, type EnsureKitOptions, type ScopeOptions } from './light';
export { LAYERS, HOST_Z_INDEX } from './layers';

export * from './behaviors/focusTrap';
export * from './behaviors/dismissable';
export * from './behaviors/position';
export * from './behaviors/modal';
export * from './behaviors/reserve';
export * from './behaviors/redraw';

export * from './primitives/button';
export * from './primitives/input';
export * from './primitives/textarea';
export * from './primitives/select';
export * from './primitives/combobox';
export * from './primitives/checkbox';
export { radio, radioGroup, type RadioOptions, type RadioGroupOptions, type RadioGroupOption } from './primitives/radio';
export * from './primitives/switch';
export * from './primitives/slider';
export * from './primitives/field';
export * from './primitives/card';
export * from './primitives/badge';
export * from './primitives/separator';
export * from './primitives/tabs';
export * from './primitives/dialog';
export * from './primitives/sheet';
export * from './primitives/popover';
export * from './primitives/tooltip';
export * from './primitives/toast';
export * from './primitives/progress';
export * from './primitives/scrollArea';
export * from './primitives/kbd';
export * from './primitives/emptyState';
export * from './primitives/skeleton';

export * from './theme/color';
export * from './theme/palette';
export * from './theme/backdrop';

export * from './settings/tiles';
export * from './settings/row';
export * from './settings/swatches';
export * from './settings/preview';
export * from './settings/colorPicker';
export * from './settings/schematic';
export * from './settings/pageMock';
export * from './settings/peek';

export * from './viewer/viewMath';
export * from './viewer/zoomCanvas';
export * from './viewer/lightbox';

export * from './player/media';
export * from './player/prefs';
export * from './player/gestures';
export * from './player/player';
export * from './player/settings';
export * from './player/engines';
export { playerIcon, PLAYER_ICONS } from './player/icons';

export { setKitMotion, getKitMotion, motionLevel, type KitMotion } from './motion/motion';
export { setKitHostData } from './root';
export { setButtonSuccess, type ButtonSuccessOptions } from './primitives/button';
export { segmented, getSegmentedValue, setSegmentedValue, type SegmentedOptions, type SegmentedOption } from './primitives/segmented';
export { copyButton, type CopyButtonOptions } from './primitives/copyButton';
export { holdButton, type HoldButtonOptions } from './primitives/holdButton';
export { odometer, setOdometer, getOdometerValue, type OdometerOptions } from './primitives/odometer';
export { numberStepper, getStepperValue, setStepperValue, type NumberStepperOptions } from './primitives/numberStepper';
export { type SwitchLook } from './primitives/switchLooks.styles';
export { sideNav, type SideNavOptions, type SideNavHandle, type SideNavNode, type SideNavItem, type SideNavGroup, type SideNavSeparator, type SideNavLook } from './primitives/sideNav';
export { sideTabs, type SideTabsOptions, type SideTabsHandle } from './primitives/sideTabs';
export { alert, type AlertOptions, type AlertVariant } from './primitives/alert';
export { chip, type ChipOptions, type ChipVariant } from './primitives/chip';
export { materialScheme, materialTokens, applyMaterial, tonalPalette, hctColor, hctOf, type MaterialScheme, type MaterialSchemeOptions, type TonalPalette } from './theme/material';
export { setKitSkin, applySkin, type KitSkin } from './theme/skin';
export { materialSkinStyles } from './theme/material.styles';
