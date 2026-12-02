// Print each flower species as ASCII in the terminal: `npm run flora [species] [yaw]`
import { SPECIES_IDS, getModel, SPECIES, type SpeciesId } from '../src/flora/species.ts';
import { createFrame, frameToString, renderFrame } from '../src/flora/raster.ts';

const args = process.argv.slice(2);
const ids = (args[0] ? [args[0]] : SPECIES_IDS) as SpeciesId[];
const yaw = args[1] ? Number(args[1]) : 0.6;

for (const id of ids) {
  const model = getModel(id, true);
  const f = createFrame(90, 44);
  renderFrame(model, f, { yaw, pitch: -0.45, aspect: 0.5, time: 0, flicker: SPECIES[id].flicker });
  console.log(`── ${id} (${model.count} pts) ──`);
  console.log(frameToString(f));
}
