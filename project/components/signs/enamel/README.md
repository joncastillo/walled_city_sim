# Enamel sign

Run npm run dev and open /?preview=sign. Pass the label, width and height in metres, background and ink CSS colours, then optional glow strength. Tall signs read downwards. Traditional Chinese text requires a suitable system font.

enamelPlate({ text, width, height, number }) in plate.ts returns a tall pressed plate with a rolled rim, screws and rust chips. border and font set the frame colour and the face of the characters. Origin at the middle of the back, faces +Z. Used by the lane keep-clear sign.
