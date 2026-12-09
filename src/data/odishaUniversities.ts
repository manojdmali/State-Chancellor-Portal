import { University } from '../types/portal';

export type OdishaUniversityRecord = {
  code: string;
  name: string;
  city: string;
  district: string;
  directoryBadge: string;
  universityType: NonNullable<University['universityType']>;
  established: number;
  listedCollegeCount?: number;
  presenceLabel: string;
  presenceNote: string;
  listedProgrammeCount: number;
};

export const ODISHA_UNIVERSITIES: OdishaUniversityRecord[] = [
  { code: 'UU', name: 'Utkal University', city: 'Bhubaneswar', district: 'Khordha', directoryBadge: 'Affiliating', universityType: 'Affiliating General University', established: 1943, listedCollegeCount: 325, presenceLabel: '325', presenceNote: 'Colleges', listedProgrammeCount: 96 },
  { code: 'SPU', name: 'Sambalpur University', city: 'Burla', district: 'Sambalpur', directoryBadge: 'Affiliating', universityType: 'Affiliating General University', established: 1967, listedCollegeCount: 150, presenceLabel: '150', presenceNote: 'Colleges', listedProgrammeCount: 68 },
  { code: 'BAM', name: 'Berhampur University', city: 'Berhampur', district: 'Ganjam', directoryBadge: 'Affiliating', universityType: 'Affiliating General University', established: 1967, listedCollegeCount: 135, presenceLabel: '135', presenceNote: 'Colleges', listedProgrammeCount: 62 },
  { code: 'MSCBU', name: 'Maharaja Sriram Chandra Bhanja Deo University', city: 'Baripada', district: 'Mayurbhanj', directoryBadge: 'Affiliating', universityType: 'Affiliating General University', established: 1998, listedCollegeCount: 95, presenceLabel: '95', presenceNote: 'Colleges', listedProgrammeCount: 44 },
  { code: 'FMU', name: 'Fakir Mohan University', city: 'Balasore', district: 'Balasore', directoryBadge: 'Affiliating', universityType: 'Affiliating General University', established: 1999, listedCollegeCount: 80, presenceLabel: '80', presenceNote: 'Colleges', listedProgrammeCount: 41 },
  { code: 'GMU', name: 'Gangadhar Meher University', city: 'Sambalpur', district: 'Sambalpur', directoryBadge: 'Affiliating', universityType: 'Affiliating General University', established: 2015, listedCollegeCount: 70, presenceLabel: '70', presenceNote: 'Colleges', listedProgrammeCount: 38 },
  { code: 'RAJU', name: 'Rajendra University', city: 'Balangir', district: 'Balangir', directoryBadge: 'Affiliating', universityType: 'Affiliating General University', established: 2020, listedCollegeCount: 60, presenceLabel: '60', presenceNote: 'Colleges', listedProgrammeCount: 30 },
  { code: 'VDU', name: 'Vikram Deb University', city: 'Jeypore', district: 'Koraput', directoryBadge: 'Affiliating', universityType: 'Affiliating General University', established: 2023, listedCollegeCount: 55, presenceLabel: '55', presenceNote: 'Colleges', listedProgrammeCount: 28 },
  { code: 'KALU', name: 'Kalahandi University', city: 'Bhawanipatna', district: 'Kalahandi', directoryBadge: 'Affiliating', universityType: 'Affiliating General University', established: 2020, listedCollegeCount: 45, presenceLabel: '45', presenceNote: 'Colleges', listedProgrammeCount: 24 },
  { code: 'DDU', name: 'Dharanidhar University', city: 'Keonjhar', district: 'Keonjhar', directoryBadge: 'Affiliating', universityType: 'Affiliating General University', established: 2023, listedCollegeCount: 40, presenceLabel: '40', presenceNote: 'Colleges', listedProgrammeCount: 22 },
  { code: 'SJSU', name: 'Shree Jagannath Sanskrit University', city: 'Puri', district: 'Puri', directoryBadge: 'Specialised · Sanskrit', universityType: 'State Public University', established: 1981, listedCollegeCount: 26, presenceLabel: '26', presenceNote: 'Colleges', listedProgrammeCount: 18 },
  { code: 'RAVU', name: 'Ravenshaw University', city: 'Cuttack', district: 'Cuttack', directoryBadge: 'Unitary', universityType: 'State Public University', established: 2006, presenceLabel: 'Campus', presenceNote: 'Unitary', listedProgrammeCount: 54 },
  { code: 'RDWU', name: "Rama Devi Women's University", city: 'Bhubaneswar', district: 'Khordha', directoryBadge: "Unitary · Women's", universityType: 'State Public University', established: 2015, presenceLabel: 'Campus', presenceNote: 'Unitary', listedProgrammeCount: 36 },
  { code: 'KHUU', name: 'Khallikote Unitary University', city: 'Berhampur', district: 'Ganjam', directoryBadge: 'Unitary', universityType: 'State Public University', established: 2021, presenceLabel: 'Campus', presenceNote: 'Unitary', listedProgrammeCount: 30 },
  { code: 'UUCL', name: 'Utkal University of Culture', city: 'Bhubaneswar', district: 'Khordha', directoryBadge: 'Specialised · Culture & Arts', universityType: 'State Public University', established: 1999, presenceLabel: 'Campus', presenceNote: 'Unitary', listedProgrammeCount: 16 },
  { code: 'ODIU', name: 'Odia University', city: 'Satyabadi', district: 'Puri', directoryBadge: 'Specialised · Language', universityType: 'State Public University', established: 2018, presenceLabel: 'Campus', presenceNote: 'Unitary', listedProgrammeCount: 10 },
  { code: 'OSOU', name: 'Odisha State Open University', city: 'Sambalpur', district: 'Sambalpur', directoryBadge: 'Specialised · Open & Distance', universityType: 'State Public University', established: 2015, presenceLabel: 'ODL', presenceNote: 'Distance mode', listedProgrammeCount: 23 },
];
