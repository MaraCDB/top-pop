import { PICTURE_NAMES, type PictureName } from '../core/names';
import type { Catalog } from '../core/sheets';
import { PanelButton } from './PanelButton';
import { PanelFrame, type PanelControls } from './PanelFrame';

interface PicturesProps {
  texts: Catalog['texts'];
  controls: PanelControls;
  current: PictureName;
  onPick: (picture: PictureName) => void;
  onClose: () => void;
}

/**
 * The panel of the frame in the home room: one button for each picture, the one that hangs in the frame is pressed. Picking leaves the panel open.
 */
export function Pictures({ texts, controls, current, onPick, onClose }: PicturesProps) {
  return (
    <PanelFrame controls={controls} title={texts['pictures-title']} closeLabel={texts.close} onClose={onClose}>
      <div class="panel-actions">
        {PICTURE_NAMES.map((name) => (
          <PanelButton key={name} isPressed={name === current} onTap={() => onPick(name)}>
            {texts[`picture-${name}`]}
          </PanelButton>
        ))}
      </div>
    </PanelFrame>
  );
}
