// Where things stand in the room (metres). Desktop: Zayed beside the table's right edge (as seen by the visitor), a little toward
// the visitor, so he and the whole table are in one shot. Phone (portrait): he stands in front of the table's right corner, nearer the
// camera, so that the whole table fits the narrow frame and he is drawn large; the screens rise over the table's front half.
export const ZAYED_POS: [number, number, number] = [1.74, 0, 0.28];
export const ZAYED_POS_PHONE: [number, number, number] = [0.98, 0, 2.3];
export const zayedPos = (phone: boolean): [number, number, number] => (phone ? ZAYED_POS_PHONE : ZAYED_POS);
// phone: while a screen is open he walks to just under it (left, in front of the table), so that he stays in the frame of the
// screen's shot; he walks back when it closes
export const ZAYED_PRESENT_PHONE: [number, number, number] = [0.6, 0, 1.22];
// the render layer of Zayed's figure: drawn after the bloom by Effects (FigurePass), never by the main render pass
export const FIGURE_LAYER = 2;
