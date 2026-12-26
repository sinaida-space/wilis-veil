// Each feature belongs to a chapter. The same names appear on the plan and in the static navigation.
export const editions = [
  ['basics', 'evening', 'Your evening with Giselle', 'Before the curtain and after', 'A first visit without spoilers and twelve cards to print and fill in by hand, one for each moment of an evening at the ballet.'],
  ['scenes', 'gestures', 'One gesture, two centuries', 'Read the mime', 'Trace seven gestures from the dress to the farewell, then compare five ways of staging Giselle’s death.'],
  ['scenes', 'wilis', 'Anatomy of a Wili', 'The corps, costume and dawn', 'Explore the geometry of the corps de ballet and the making of a ghost in the second act of Giselle.'],
  ['music', 'scorebook', 'The record sleeve', 'At the conductor’s desk', 'Open the sleeve, follow fifteen themes from Giselle and study the choices a conductor makes with a dancer.'],
  ['premiere', 'premiere', 'A night in 1841', 'Inside the theatre', 'Visit the first night of Giselle in Paris through a period print, the audience and the machinery of the stage.'],
  ['versions', 'lineage', 'A family tree', 'Who taught whom', 'Trace Giselle from Paris to later revivals and reinterpretations through dancers, teachers and written records.'],
  ['readings', 'perspectives', 'Ways of seeing', 'Ten readings and a glossary', 'Read ten essays on Giselle, follow their references and explore a multilingual glossary of the ballet.'],
  ['readings', 'table', 'The manuscript table', 'Evidence and disagreements', 'Examine prints at close range and weigh conflicting readings of Giselle against the evidence cited by scholars.'],
].map(([chapter, slug, t, s, description]) => ({ chapter, slug, t, s, description, href: slug + '.html' }));
