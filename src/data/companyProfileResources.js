/**
 * Company Profile Download resources.
 *
 * To publish a real document:
 * 1. Put the file in the matching folder under public/downloads/.
 * 2. Replace the placeholder title, description, file type and file size below.
 * 3. Set isAvailable to true.
 *
 * For PPT/PPTX presentations, previewPath must point to a PDF version and
 * downloadPath must point to the original presentation file.
 * Add more presentation objects to the Business Presentations resources array;
 * no page-code change is needed.
 */
export const companyProfileResourceSections = [
  {
    id: 'company-profile-pdf',
    title: 'Company Profile PDF',
    description:
      'Download the Eagle Groups company profile document for an overview of the group and its companies.',
    resources: [
      {
        id: 'eagle-groups-company-profile',
        title: '[Placeholder] Eagle Groups Company Profile',
        description:
          '[Placeholder description — replace with a short summary of the final company profile PDF.]',
        fileType: 'PDF',
        fileSize: '[File size to be added]',
        previewPath: '/downloads/company-profile/eagle-groups-company-profile.pdf',
        downloadPath: '/downloads/company-profile/eagle-groups-company-profile.pdf',
        downloadFilename: 'Eagle-Groups-Company-Profile.pdf',
        thumbnail: '/downloads/thumbnails/company-profile-placeholder.svg',
        thumbnailAlt: 'Placeholder thumbnail for the Eagle Groups company profile PDF',
        isAvailable: false,
      },
    ],
  },
  {
    id: 'corporate-brochure',
    title: 'Corporate Brochure',
    description:
      'View or download the Eagle Groups corporate brochure for a concise introduction to the group.',
    resources: [
      {
        id: 'eagle-groups-corporate-brochure',
        title: '[Placeholder] Eagle Groups Corporate Brochure',
        description:
          '[Placeholder description — replace with a short summary of the final corporate brochure.]',
        fileType: 'PDF',
        fileSize: '[File size to be added]',
        previewPath: '/downloads/corporate-brochure/eagle-groups-corporate-brochure.pdf',
        downloadPath: '/downloads/corporate-brochure/eagle-groups-corporate-brochure.pdf',
        downloadFilename: 'Eagle-Groups-Corporate-Brochure.pdf',
        thumbnail: '/downloads/thumbnails/corporate-brochure-placeholder.svg',
        thumbnailAlt: 'Placeholder thumbnail for the Eagle Groups corporate brochure',
        isAvailable: false,
      },
    ],
  },
  {
    id: 'business-presentations',
    title: 'Business Presentations',
    description:
      'Preview presentation content as PDF and download the original presentation file.',
    resources: [
      {
        id: 'eagle-groups-business-presentation-placeholder',
        title: '[Placeholder] Business Presentation',
        description:
          '[Placeholder description — replace with a short summary of this presentation. Add more objects here for additional presentations.]',
        fileType: 'PPTX',
        fileSize: '[File size to be added]',
        previewPath:
          '/downloads/business-presentations/eagle-groups-business-presentation-preview.pdf',
        downloadPath:
          '/downloads/business-presentations/eagle-groups-business-presentation.pptx',
        downloadFilename: 'Eagle-Groups-Business-Presentation.pptx',
        thumbnail: '/downloads/thumbnails/business-presentation-placeholder.svg',
        thumbnailAlt: 'Placeholder thumbnail for an Eagle Groups business presentation',
        isAvailable: false,
      },
    ],
  },
];
