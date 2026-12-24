# Holiday Games Preview

A free public play site for two private holiday games.

- Hub: [https://johnbecher.github.io/HolidayPreview/](https://johnbecher.github.io/HolidayPreview/)
- Holiday Cheer Village: [https://johnbecher.github.io/HolidayPreview/holiday-cheer/](https://johnbecher.github.io/HolidayPreview/holiday-cheer/)
- Rescue Santa Claus: [https://johnbecher.github.io/HolidayPreview/rescue-santa-claus/](https://johnbecher.github.io/HolidayPreview/rescue-santa-claus/)

On a phone, turn the device sideways. The games fit the visible screen so browser bars stay out of the play area. Use **Full screen** when the browser allows it, or add the page to the Home Screen to hide those bars.

On a phone or tablet, Rescue Santa Claus puts one walk arrow on each far edge. JUMP and the helper skill sit inside those arrows. From left to right the pads are: left, JUMP, action, right. Walk, jump, and the skill can be held together. Desktop keeps the original pad row.

The source repos stay private:

- [johnbecher/HolidayCheer](https://github.com/johnbecher/HolidayCheer)
- [johnbecher/RescueSantaClaus](https://github.com/johnbecher/RescueSantaClaus)

This preview repo holds only the playable files.

## Refresh the preview

From this folder:

```powershell
powershell -File .\refresh.ps1
```

Then commit and push `HolidayPreview`. GitHub Pages updates from `main`.

## Take the preview down

1. On GitHub, open **HolidayPreview → Settings → Pages** and disable Pages, or
2. Make `HolidayPreview` private, or delete the repo.

The private source games stay as they are. The same static files can later move to another free host if we pivot.
