# Company Profile Download files

Place the real documents in these folders using the filenames referenced by
`src/data/companyProfileResources.js`, or update that data file if you use
different filenames.

## Company Profile PDF

`public/downloads/company-profile/eagle-groups-company-profile.pdf`

## Corporate Brochure

`public/downloads/corporate-brochure/eagle-groups-corporate-brochure.pdf`

## Business Presentations

Preview PDF:
`public/downloads/business-presentations/eagle-groups-business-presentation-preview.pdf`

Original presentation:
`public/downloads/business-presentations/eagle-groups-business-presentation.pptx`

For every additional presentation, add both its PDF preview and original
PPT/PPTX file, then add one resource object to the Business Presentations
section in `src/data/companyProfileResources.js`.

## Thumbnails

`public/downloads/thumbnails/`

Replace each placeholder SVG with the document cover image, or update the
thumbnail path in the data file.

After adding a real file, update its title, description, file type and file
size in the data file and set `isAvailable: true`.
