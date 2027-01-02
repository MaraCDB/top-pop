import { ANIMALS, PIECE_PLACES } from '../core/names';
import type { AvatarLook, Catalog } from '../core/sheets';
import { PIECE_COST, pieceId, type Wardrobe } from '../core/tickets';
import { PanelButton } from './PanelButton';
import { PanelFrame, type PanelControls } from './PanelFrame';

interface LaptopProps {
  texts: Catalog['texts'];
  controls: PanelControls;
  wardrobe: Wardrobe;
  look: AvatarLook;
  onPreview: (look: AvatarLook) => void;
  onBuy: (id: string) => void;
  onClose: () => void;
}

/**
 * The panel of the laptop on the desk: the tickets and every costume piece, by animal. A tap on a piece tries it on the player without spending; the button next to it takes it for `PIECE_COST` tickets, with no confirmation.
 */
export function Laptop({ texts, controls, wardrobe, look, onPreview, onBuy, onClose }: LaptopProps) {
  const canAfford = wardrobe.tickets >= PIECE_COST;
  return (
    <PanelFrame controls={controls} title={texts['laptop-title']} closeLabel={texts.close} isScrolled onClose={onClose}>
      <div class="laptop">
        <p>
          {texts['laptop-tickets']}: {wardrobe.tickets}
        </p>
        {ANIMALS.map((animal) => (
          <section key={animal}>
            <h3>{texts[`animal-${animal}`]}</h3>
            <ul>
              {PIECE_PLACES.map((place) => {
                const id = pieceId(animal, place);
                const isOwned = wardrobe.pieces.includes(id);
                return (
                  <li key={id} class="panel-actions">
                    <PanelButton onTap={() => onPreview({ ...look, [`${place}Piece`]: animal })}>{texts[`piece-${id}`]}</PanelButton>
                    {!isOwned && <span>{texts['laptop-cost']}</span>}
                    <PanelButton isDisabled={isOwned || !canAfford} onTap={() => onBuy(id)}>
                      {texts[isOwned ? 'laptop-owned' : 'laptop-take']}
                    </PanelButton>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </PanelFrame>
  );
}
