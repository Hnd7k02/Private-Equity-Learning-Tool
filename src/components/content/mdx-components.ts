/**
 * Components available in every module MDX file without an import.
 * Interactive figures (islands) are imported explicitly from '@/components/figures/…'.
 */
import Num from './Num.astro';
import Fact from './Fact.astro';
import Formula from './Formula.astro';
import Praxis from './Praxis.astro';
import Derivation from './Derivation.astro';
import Takeaway from './Takeaway.astro';
import Figure from './Figure.astro';
import Callout from './Callout.astro';
import Table from './Table.astro';
import Gloss from './Gloss.astro';
import Link from './Link.astro';

export const mdxComponents = {
  Num,
  Fact,
  Formula,
  Praxis,
  Derivation,
  Takeaway,
  Figure,
  Callout,
  Gloss,
  Link,
  // Markdown tables render through the focusable scroll wrapper.
  table: Table,
};
