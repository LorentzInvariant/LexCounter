export interface ArchivalDocument {
  id: string;
  filename: string;
  fileType: 'PDF' | 'JPEG' | 'PNG' | 'SPECIMEN';
  mimeType: string;
  fileSizeBytes: number;
  status: 'ready' | 'processing' | 'analysed' | 'error';
  errorMessage?: string;
  previewUrl?: string;
  base64Data?: string;
  rawFile?: File;
  isHandwritten?: boolean;
  pageCount: number;
  pages: string[];
  extractedText: string;
  uncertainSegments: string[];
  sourceDescription?: string;
  createdAt: string;
}

export const ARCHIVAL_SPECIMENS: ArchivalDocument[] = [
  {
    id: 'specimen-newton-optics',
    filename: 'Newton_Opticks_Book_I_1704.pdf',
    fileType: 'PDF',
    mimeType: 'application/pdf',
    fileSizeBytes: 1845200,
    status: 'analysed',
    isHandwritten: false,
    pageCount: 2,
    sourceDescription: 'Sample Printed Document (1704)',
    createdAt: '1704-04-01',
    uncertainSegments: ['[refrangibility?]'],
    pages: [
      `My Design in this Book is not to explain the Properties of Light by Hypotheses, but to propose and prove them by Reason and Experiments: In order to which I shall premise the following Definitions and Axioms.\n\nBy the Rays of Light I understand its least Parts, and those as well Successive in the same Lines, as Contemporary in several Lines. For it is manifest that Light consists of Parts, both Successive and Contemporary; because in the same place you may stop that which comes one moment, and let pass that which comes presently after; and at the same time you may stop it in any one place, and let it pass in any other. That part of Light which is stopp'd cannot be the same with that which is let pass. The least Light or part of Light, which may be stopp'd alone without the rest of the Light, or propagated alone, or do or suffer any thing alone, which the rest of the Light doth not or suffers not, I call a Ray of Light.\n\nRefrangibility of the Rays of Light, is their Disposition to be refracted or turned out of their Way in passing out of one transparent Body or Medium into another. And a greater or less [refrangibility?] of Rays, is their Disposition to be turned more or less out of their Way in like Incidences on the same Medium.`,
      `Reflexibility of Rays, is their Disposition to be reflected or turned back into the same Medium from any other Medium upon whose Surface they fall. And Rays are more or less reflexible, which are turned back more or less easily.\n\nThe Light of the Sun consists of Rays differently Refrangible. The Rays which differ in Refrangibility, when parted from one another, appear coloured with different Colours. In a dark Chamber, at a round Hole about one third Part of an Inch broad made in the Shut of a Window, I placed a Glass Prism, whereby the Beam of the Sun's Light, which came in at that Hole, might be refracted upwards toward the opposite Wall of the Chamber, and there form a coloured Image of the Sun. The Axis of the Prism was perpendicular to the incident Rays. About this Axis I turned the Prism slowly, and saw the refracted Light on the Wall, or coloured Image of the Sun, first to descend, and then to ascend. Between the Descent and Ascent, when the Image seemed Stationary, I stopped the Prism, and fixed it in that Posture, that it should be moved no more.`
    ],
    extractedText: `--- Page 1 ---\nMy Design in this Book is not to explain the Properties of Light by Hypotheses, but to propose and prove them by Reason and Experiments: In order to which I shall premise the following Definitions and Axioms.\n\nBy the Rays of Light I understand its least Parts, and those as well Successive in the same Lines, as Contemporary in several Lines. For it is manifest that Light consists of Parts, both Successive and Contemporary; because in the same place you may stop that which comes one moment, and let pass that which comes presently after; and at the same time you may stop it in any one place, and let it pass in any other. That part of Light which is stopp'd cannot be the same with that which is let pass. The least Light or part of Light, which may be stopp'd alone without the rest of the Light, or propagated alone, or do or suffer any thing alone, which the rest of the Light doth not or suffers not, I call a Ray of Light.\n\nRefrangibility of the Rays of Light, is their Disposition to be refracted or turned out of their Way in passing out of one transparent Body or Medium into another. And a greater or less [refrangibility?] of Rays, is their Disposition to be turned more or less out of their Way in like Incidences on the same Medium.\n\n--- Page 2 ---\nReflexibility of Rays, is their Disposition to be reflected or turned back into the same Medium from any other Medium upon whose Surface they fall. And Rays are more or less reflexible, which are turned back more or less easily.\n\nThe Light of the Sun consists of Rays differently Refrangible. The Rays which differ in Refrangibility, when parted from one another, appear coloured with different Colours. In a dark Chamber, at a round Hole about one third Part of an Inch broad made in the Shut of a Window, I placed a Glass Prism, whereby the Beam of the Sun's Light, which came in at that Hole, might be refracted upwards toward the opposite Wall of the Chamber, and there form a coloured Image of the Sun. The Axis of the Prism was perpendicular to the incident Rays. About this Axis I turned the Prism slowly, and saw the refracted Light on the Wall, or coloured Image of the Sun, first to descend, and then to ascend. Between the Descent and Ascent, when the Image seemed Stationary, I stopped the Prism, and fixed it in that Posture, that it should be moved no more.`
  },
  {
    id: 'specimen-faraday-diary',
    filename: 'Faraday_Laboratory_Folio_1831.jpg',
    fileType: 'JPEG',
    mimeType: 'image/jpeg',
    fileSizeBytes: 942100,
    status: 'analysed',
    isHandwritten: true,
    pageCount: 1,
    sourceDescription: 'Cursive Laboratory Manuscript · Royal Institution (1831)',
    createdAt: '1831-08-29',
    uncertainSegments: ['[galvanometer?]', '[illegible]'],
    pages: [
      `Have had an iron ring made (soft iron), iron round and seven-eighths of an inch thick and ring six inches in external diameter. Wound many coils of copper wire round one half, the coils being separated by twine and calico — there were three lengths of wire each about twenty-four feet long and they could be connected as one length or used as separate lengths. By trial with a trough each was insulated from the other. Will call this side of the ring A. On the other side but separated by an interval was wound wire in two pieces together amounting to about sixty feet in length, the direction being as with the former coils; this side call B.\n\nCharged a battery of ten pairs of plates four inches square. Made the coil on B side one coil and connected its extremities by a copper wire passing to a distance and just over a magnetic needle (three feet from iron ring). Then connected the ends of one of the pieces on A side with battery; immediately a sensible effect on needle. It oscillated and settled at last in original position. On breaking connection of A side with battery again a disturbance of the needle.\n\nConnected the ends of the compound coil B with the [galvanometer?] by long copper wire. When contact was made on side A, the needle deflected strongly; while contact continued, the needle returned to rest; when contact was broken, the needle deflected in the opposite direction [illegible] showing a transient current induced by the magnetic state of the iron ring.`
    ],
    extractedText: `--- Page 1 ---\nHave had an iron ring made (soft iron), iron round and seven-eighths of an inch thick and ring six inches in external diameter. Wound many coils of copper wire round one half, the coils being separated by twine and calico — there were three lengths of wire each about twenty-four feet long and they could be connected as one length or used as separate lengths. By trial with a trough each was insulated from the other. Will call this side of the ring A. On the other side but separated by an interval was wound wire in two pieces together amounting to about sixty feet in length, the direction being as with the former coils; this side call B.\n\nCharged a battery of ten pairs of plates four inches square. Made the coil on B side one coil and connected its extremities by a copper wire passing to a distance and just over a magnetic needle (three feet from iron ring). Then connected the ends of one of the pieces on A side with battery; immediately a sensible effect on needle. It oscillated and settled at last in original position. On breaking connection of A side with battery again a disturbance of the needle.\n\nConnected the ends of the compound coil B with the [galvanometer?] by long copper wire. When contact was made on side A, the needle deflected strongly; while contact continued, the needle returned to rest; when contact was broken, the needle deflected in the opposite direction [illegible] showing a transient current induced by the magnetic state of the iron ring.`
  }
];
