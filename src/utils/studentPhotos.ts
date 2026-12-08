import femaleAarohi from '../assets/images/student_female_aarohi_1796705604503.jpg';
import femaleNandini from '../assets/images/student_female_nandini_1796705597473.jpg';
import femaleShreya from '../assets/images/student_female_shreya_1796705604693.jpg';
import maleAarav from '../assets/images/student_male_aarav_1796705605996.jpg';
import maleAditya from '../assets/images/student_male_aditya_1796705608680.jpg';
import maleRohan from '../assets/images/student_male_rohan_1796705607448.jpg';
import { AdmissionApplication, StudentProfile } from '../types/portal';

const FEMALE_PORTRAITS = [femaleAarohi, femaleNandini, femaleShreya];
const MALE_PORTRAITS = [maleAarav, maleAditya, maleRohan];
const ALL_PORTRAITS = [femaleAarohi, maleAarav, femaleNandini, maleAditya, femaleShreya, maleRohan];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getDefaultStudentPhoto(
  studentKey: string,
  gender?: StudentProfile['gender']
): string {
  const h = hashString(studentKey || 'STU-DEFAULT');
  if (gender === 'Female') {
    return FEMALE_PORTRAITS[h % FEMALE_PORTRAITS.length];
  }
  if (gender === 'Male') {
    return MALE_PORTRAITS[h % MALE_PORTRAITS.length];
  }
  return ALL_PORTRAITS[h % ALL_PORTRAITS.length];
}

export function resolveStudentPhoto(
  student?: Pick<StudentProfile, 'id' | 'gender' | 'photoUrl' | 'fullName'> | null,
  applications?: AdmissionApplication[]
): string | undefined {
  if (applications && applications.length > 0) {
    for (const app of applications) {
      const photoDoc = app.documents.find(
        (d) => d.docType === 'Photograph' && d.previewBase64 && d.mimeType.startsWith('image/')
      );
      if (photoDoc?.previewBase64) {
        return `data:${photoDoc.mimeType};base64,${photoDoc.previewBase64}`;
      }
    }
  }
  if (student?.photoUrl) {
    return student.photoUrl;
  }
  if (student?.id || student?.fullName) {
    return getDefaultStudentPhoto(student.id || student.fullName || 'STU', student.gender);
  }
  return undefined;
}
