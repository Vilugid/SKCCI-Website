export interface ShepherdsModule {
  num: string;
  theme: string;
  grudemAlignment: string;
  scriptureMemory: string;
  format: string;
  isInPersonLab: boolean;
}

export interface ShepherdsSemester {
  id: 'SI1' | 'SI2' | 'SI3';
  phaseLabel: string;
  semesterLabel: string;
  semesterLabelTl: string;
  shortTitle: string;
  fullTitle: string;
  fullTitleTl: string;
  moduleCountLabel: string;
  grudemScopeShort: string;
  grudemScopeLong: string;
  anchorScripture: string;
  cohortDuration: string;
  graduationDeliverable: string;
  calendarMonths: string;
  modules: ShepherdsModule[];
}

export interface AcademicCalendarBlock {
  block: string;
  duration: string;
  type: 'coursework' | 'sabbatical' | 'culmination';
  focus: string;
  rhythms: string;
}

export const SHEPHERDS_PROSPECTUS_PDF_URL =
  '/assets/aistudio/Shepherds_Institute_Curriculum_Prospectus_53c910cf.pdf';

export const SHEPHERDS_SEMESTERS: ShepherdsSemester[] = [
  {
    id: 'SI1',
    phaseLabel: 'Phase 1: SI1',
    semesterLabel: 'Semester 1',
    semesterLabelTl: 'Unang Semestre',
    shortTitle: 'Heart, Character & Disciplines',
    fullTitle: "The Shepherd's Heart, Character & Spiritual Disciplines",
    fullTitleTl: 'Puso ng Pastol, Karakter at mga Espirituwal na Disiplina',
    moduleCountLabel: '12 Modules · Grudem Parts 1, 2 & 3',
    grudemScopeShort: 'Parts 1–3: Word, God & Humanity (Ch. 1–25)',
    grudemScopeLong:
      'Integrating Grudem Part 1 (Word of God), Part 2 (Doctrine of God), and Part 3 (Doctrine of Man)',
    anchorScripture: 'Psalm 23; 1 Timothy 3:1–7',
    cohortDuration: '12 Weeks (3 In-Person Labs, 9 Online)',
    graduationDeliverable: 'Rule of Life Plan, Scripture Memory Recitation & Covenant',
    calendarMonths: 'Months 1–3',
    modules: [
      {
        num: '01',
        theme: 'The Chief Shepherd & Under-Shepherd',
        grudemAlignment:
          'Ch. 1: Introduction to Systematic Theology (Definition, Purpose & Posture)',
        scriptureMemory: 'Matthew 28:18–20',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '02',
        theme: 'Authority & Sufficiency of the Word',
        grudemAlignment:
          'Ch. 2, 4, 8: The Word of God, Authority, and Sufficiency of Scripture',
        scriptureMemory: '2 Timothy 3:16; Psalm 119:1',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '03',
        theme: "Inerrancy, Clarity & The Shepherd's Study",
        grudemAlignment:
          'Ch. 3, 5, 6, 7: Biblical Canon, Inerrancy, Clarity, and Necessity of Scripture',
        scriptureMemory: 'Psalm 12:6; Deut 6:6–7',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '04',
        theme: 'Spiritual Disciplines & Knowability of God',
        grudemAlignment:
          'Ch. 9–10: The Existence and Knowability of God (Communion & Meditation)',
        scriptureMemory: 'Psalm 145:1–3',
        format: 'In-Person Lab 1',
        isInPersonLab: true,
      },
      {
        num: '05',
        theme: 'Holiness, Integrity & Divine Attributes',
        grudemAlignment:
          'Ch. 11–13: Incommunicable and Communicable Attributes of God',
        scriptureMemory: 'Exodus 34:6–7; Ps 102:25–27',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '06',
        theme: 'The Trinity: Community, Humility & Ministry',
        grudemAlignment:
          'Ch. 14: God in Three Persons: The Trinity (Ontological Equality & Economic Roles)',
        scriptureMemory: 'Matthew 3:16–17',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '07',
        theme: 'Providence, Sovereignty & Pastoral Pacing',
        grudemAlignment:
          "Ch. 15–16: Creation and God's Providence (Sabbath & Resting in Sovereignty)",
        scriptureMemory: 'Romans 8:28',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '08',
        theme: "The Minister's Prayer Life & Spiritual Battle",
        grudemAlignment:
          'Ch. 17–20: Miracles, Prayer, Angels, and Satan & Demons',
        scriptureMemory: 'Hebrews 4:14–16; James 4:7–8',
        format: 'In-Person Lab 2',
        isInPersonLab: true,
      },
      {
        num: '09',
        theme: 'The Imago Dei & Pastoral Dignity',
        grudemAlignment:
          'Ch. 21–22: The Creation of Man; Man as Male and Female in Home & Ministry',
        scriptureMemory: 'Genesis 1:26–27',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '10',
        theme: 'Total Depravity & Human Brokenness',
        grudemAlignment:
          'Ch. 23–24: Essential Nature of Man and The Doctrine of Sin in Soul Care',
        scriptureMemory: 'Psalm 51:1–4; 2 Cor 7:1',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '11',
        theme: 'Covenant Foundations for Ministry',
        grudemAlignment:
          'Ch. 25: The Covenants Between God and Man (Works, Redemption, and Grace)',
        scriptureMemory: 'Jeremiah 31:33',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '12',
        theme: 'Capstone: Rule of Life & Pastoral Covenant',
        grudemAlignment:
          'SI1 Synthesis: Formulating a Personal Rule of Life, Family Governance & Ethics Pledge',
        scriptureMemory: '1 Timothy 4:16',
        format: 'In-Person Lab 3',
        isInPersonLab: true,
      },
    ],
  },
  {
    id: 'SI2',
    phaseLabel: 'Phase 2: SI2',
    semesterLabel: 'Semester 2',
    semesterLabelTl: 'Ikalawang Semestre',
    shortTitle: 'Sound Doctrine & Exegesis',
    fullTitle: 'Guarding the Flock with Sound Doctrine',
    fullTitleTl: 'Pagbabantay sa Kawan Gamit ang Wasto at Matibay na Doktrina',
    moduleCountLabel: '12 Modules · Grudem Parts 4, 5 & 7',
    grudemScopeShort: 'Parts 4, 5 & 7: Christ, Salvation & Future (Ch. 26–43, 54–57)',
    grudemScopeLong:
      'Integrating Grudem Part 4 (Christ & Holy Spirit), Part 5 (Application of Redemption), and Part 7 (The Future)',
    anchorScripture: '2 Timothy 2:15; Titus 1:9',
    cohortDuration: '12 Weeks (3 In-Person Labs, 9 Online)',
    graduationDeliverable: 'Doctrinal Position Paper & Expository Teaching Lab',
    calendarMonths: 'Months 5–7',
    modules: [
      {
        num: '01',
        theme: 'The Person of Christ: The True Shepherd',
        grudemAlignment:
          'Ch. 26: The Person of Christ (The Hypostatic Union: Fully God and Fully Man)',
        scriptureMemory: 'John 1:1, 14',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '02',
        theme: 'Penal Substitution & Heart of the Gospel',
        grudemAlignment:
          "Ch. 27: The Atonement (Christ's Active Obedience and Sacrificial Death)",
        scriptureMemory: 'Romans 3:23–26',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '03',
        theme: 'Resurrection, Ascension & Offices of Christ',
        grudemAlignment:
          'Ch. 28–29: Resurrection and Ascension; Christ as Prophet, Priest, and King',
        scriptureMemory: '1 Cor 15:20; Heb 1:1–3',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '04',
        theme: 'The Holy Spirit in Minister & Church',
        grudemAlignment:
          'Ch. 30, 39: The Work of the Holy Spirit; Baptism in and Filling with the Holy Spirit',
        scriptureMemory: 'John 16:7; Ephesians 5:18',
        format: 'In-Person Lab 4',
        isInPersonLab: true,
      },
      {
        num: '05',
        theme: 'Sovereign Grace: Common Grace & Election',
        grudemAlignment:
          'Ch. 31–32: Common Grace; Election and Reprobation in Pastoral Perspective',
        scriptureMemory: 'Ephesians 1:3–5; Ps 145:9',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '06',
        theme: 'Gospel Call, Regeneration & Conversion',
        grudemAlignment:
          'Ch. 33–35: The Gospel Call and Effective Calling; Regeneration; Conversion (Faith & Repentance)',
        scriptureMemory: 'Romans 8:30; John 3:3, 5',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '07',
        theme: 'Justification by Faith & Adoption',
        grudemAlignment:
          "Ch. 36–37: Justification (Right Legal Standing) and Adoption into God's Family",
        scriptureMemory: 'Romans 5:1; 1 John 3:1',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '08',
        theme: 'Sanctification & Preservation of the Flock',
        grudemAlignment:
          'Ch. 38, 40, 43: Sanctification (Growth in Likeness to Christ), Perseverance of the Saints, Union with Christ',
        scriptureMemory: '1 Thess 5:23; John 10:27–28',
        format: 'In-Person Lab 5',
        isInPersonLab: true,
      },
      {
        num: '09',
        theme: 'Pastoral Care in Death & Intermediate State',
        grudemAlignment:
          'Ch. 41: Death and the Intermediate State (Shepherding the Dying and Bereaved)',
        scriptureMemory: '2 Corinthians 5:8',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '10',
        theme: 'The Blessed Hope: Return of Christ',
        grudemAlignment:
          'Ch. 54: Introduction to Eschatology and the Personal, Visible Return of Christ',
        scriptureMemory: '1 Thess 4:16–17',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '11',
        theme: 'Millennial Views & Final Judgment',
        grudemAlignment:
          'Ch. 55–56: The Millennium (Evaluating Views Charitably) and The Final Judgment & Eternal Punishment',
        scriptureMemory: 'Rev 20:4–6; 2 Cor 5:10',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '12',
        theme: 'Glorification & New Creation (Expository Lab)',
        grudemAlignment:
          'Ch. 42, 57: Glorification (Resurrection Bodies) and The New Heavens and New Earth',
        scriptureMemory: '1 Cor 15:51–53; Rev 21:1–4',
        format: 'In-Person Lab 6',
        isInPersonLab: true,
      },
    ],
  },
  {
    id: 'SI3',
    phaseLabel: 'Phase 3: SI3',
    semesterLabel: 'Semester 3',
    semesterLabelTl: 'Ikatlong Semestre',
    shortTitle: 'Governance & Multiplication',
    fullTitle: 'Leading, Protecting & Multiplying the Flock',
    fullTitleTl: 'Pamumuno, Pangangalaga at Pagpaparami ng Kawan',
    moduleCountLabel: '12 Modules · Grudem Part 6 & Praxis',
    grudemScopeShort: 'Part 6: The Church & Pastoral Praxis (Ch. 44–53)',
    grudemScopeLong:
      'Integrating Grudem Part 6 (The Doctrine of the Church) with Pastoral Governance & Multiplication',
    anchorScripture: '1 Peter 5:1–4; 2 Timothy 2:2',
    cohortDuration: '12 Weeks (3 In-Person Labs, 9 Online)',
    graduationDeliverable: '2 Timothy 2:2 Multiplication Blueprint & Commissioning',
    calendarMonths: 'Months 9–11',
    modules: [
      {
        num: '01',
        theme: 'Nature & Biblical Marks of the Church',
        grudemAlignment:
          'Ch. 44: The Church: Its Nature, Its Marks, and Its Purposes (Visible vs. Invisible Church)',
        scriptureMemory: 'Ephesians 5:25–27',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '02',
        theme: 'The Threefold Purpose of the Church',
        grudemAlignment:
          'Ch. 45: Ministry to God (Worship), Ministry to Believers (Nurture), Ministry to the World (Evangelism & Mercy)',
        scriptureMemory: 'Colossians 3:16',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '03',
        theme: 'Guarding Church Purity & Promoting Unity',
        grudemAlignment:
          'Ch. 46: The Purity and Unity of the Church (Doctrinal Fidelity and Relational Oneness)',
        scriptureMemory: 'John 17:20–21',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '04',
        theme: 'Church Governance & Pastoral Authority',
        grudemAlignment:
          'Ch. 47: The Power of the Church and Church Government (Officers: Elders, Pastors, Deacons)',
        scriptureMemory: '1 Timothy 3:1; 1 Peter 5:1–4',
        format: 'In-Person Lab 7',
        isInPersonLab: true,
      },
      {
        num: '05',
        theme: 'Means of Grace & Church Discipline',
        grudemAlignment:
          'Ch. 48: Means of Grace Within the Church & Redemptive Church Discipline for Restoration',
        scriptureMemory: 'Acts 2:42; Matt 18:15–17',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '06',
        theme: 'The Ordinance of Water Baptism',
        grudemAlignment:
          'Ch. 49: Baptism (Mode, Meaning, Subjects, and Pastoral Administration)',
        scriptureMemory: 'Matthew 28:19',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '07',
        theme: "The Lord's Supper: Shepherding Communion",
        grudemAlignment:
          "Ch. 50: The Lord's Supper (Meaning, Christ's Presence, Self-Examination, and Administration)",
        scriptureMemory: '1 Cor 11:23–26',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '08',
        theme: 'Corporate Worship in Spirit and Truth',
        grudemAlignment:
          'Ch. 51: Worship (Biblical Liturgy, Congregational Singing, and Reverent Heart Posture)',
        scriptureMemory: 'John 4:23–24',
        format: 'In-Person Lab 8',
        isInPersonLab: true,
      },
      {
        num: '09',
        theme: 'Spiritual Gifts: Equipping the Body (Pt. 1)',
        grudemAlignment:
          'Ch. 52: Gifts of the Holy Spirit (General Questions, Purpose, and Stewardship for Equipping)',
        scriptureMemory: '1 Cor 12:4–7',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '10',
        theme: 'Spiritual Gifts & Discernment (Pt. 2)',
        grudemAlignment:
          'Ch. 53: Specific Spiritual Gifts (Evaluating Views, Orderly Practice, and Edification of the Flock)',
        scriptureMemory: '1 Cor 14:1, 40',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '11',
        theme: 'Pastoral Milestones & Peacemaking',
        grudemAlignment:
          'Pastoral Praxis: Officiating Ceremonies (Weddings, Dedications, Funerals) & Conflict Resolution',
        scriptureMemory: 'Gal 6:1–2; 2 Tim 2:24–25',
        format: 'Online',
        isInPersonLab: false,
      },
      {
        num: '12',
        theme: 'Generational Multiplication & Commission',
        grudemAlignment:
          'The 2 Timothy 2:2 Pipeline: Mentoring Future Under-Shepherds, Ordination & Commissioning',
        scriptureMemory: '2 Timothy 2:2',
        format: 'In-Person Lab 9',
        isInPersonLab: true,
      },
    ],
  },
];

export const ANNUAL_ACADEMIC_CALENDAR: AcademicCalendarBlock[] = [
  {
    block: 'Months 1–3',
    duration: '12 Weeks Coursework',
    type: 'coursework',
    focus: 'Phase 1: SI1 — Heart, Character & Disciplines',
    rhythms: '9 Online Thursday Sessions + 3 Monthly In-Person Labs',
  },
  {
    block: 'Month 4',
    duration: '4-Week Sabbatical',
    type: 'sabbatical',
    focus: 'Inter-Trimester Rest & Integration 1',
    rhythms:
      'No Thursday classes. Personal rest, family margin, Rule of Life integration, and 1-on-1 pastoral check-in.',
  },
  {
    block: 'Months 5–7',
    duration: '12 Weeks Coursework',
    type: 'coursework',
    focus: 'Phase 2: SI2 — Sound Doctrine & Exegesis',
    rhythms: '9 Online Thursday Sessions + 3 Monthly In-Person Labs',
  },
  {
    block: 'Month 8',
    duration: '4-Week Sabbatical',
    type: 'sabbatical',
    focus: 'Inter-Trimester Rest & Integration 2',
    rhythms:
      'No Thursday classes. Theological reflection, catch-up reading, soul care, and cohort fellowship.',
  },
  {
    block: 'Months 9–11',
    duration: '12 Weeks Coursework',
    type: 'coursework',
    focus: 'Phase 3: SI3 — Governance & Multiplication',
    rhythms: '9 Online Thursday Sessions + 3 Monthly In-Person Labs',
  },
  {
    block: 'Month 12',
    duration: '4-Week Culmination',
    type: 'culmination',
    focus: 'Practicum Review & Commissioning',
    rhythms:
      'Evaluation of 2 Timothy 2:2 multiplication projects, solemn commissioning/ordination service, and annual rest.',
  },
];
