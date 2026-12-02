import * as stylex from '@stylexjs/stylex';
import { colorVars } from '@astryxdesign/core/theme/tokens.stylex';

export const styles = stylex.create({
	// No Card variant keeps the printed board's paper white in both themes.
	boardPaper: { backgroundColor: colorVars['--color-on-dark'] },
});
