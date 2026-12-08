import React, { useEffect, useState } from 'react';
import { AdmissionApplication, StudentProfile } from '../types/portal';
import { resolveStudentPhoto } from '../utils/studentPhotos';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'passport';

interface StudentAvatarProps {
  student?: Pick<StudentProfile, 'id' | 'fullName' | 'gender' | 'photoUrl'> | null;
  name?: string;
  fallbackName?: string;
  studentId?: string;
  gender?: StudentProfile['gender'];
  photoUrl?: string;
  applications?: AdmissionApplication[];
  size?: AvatarSize;
  shape?: 'circle' | 'rounded' | 'passport';
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-lg',
  passport: 'w-24 h-28 text-xl',
};

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  student,
  name,
  fallbackName,
  studentId,
  gender,
  photoUrl,
  applications,
  size = 'sm',
  shape = size === 'passport' ? 'passport' : 'circle',
  className = '',
}) => {
  const displayName = student?.fullName ?? name ?? fallbackName ?? 'Candidate';
  const resolvedSrc =
    photoUrl ||
    resolveStudentPhoto(
      student ??
        (studentId || name || fallbackName
          ? { id: studentId ?? displayName, fullName: displayName, gender: gender ?? 'Female' }
          : null),
      applications
    );

  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedSrc]);

  const shapeClass =
    shape === 'circle'
      ? 'rounded-full'
      : shape === 'passport'
        ? 'rounded-md border-2 border-[#0F294A]'
        : 'rounded-lg';

  const baseBox = `${SIZE_CLASSES[size]} ${shapeClass} shrink-0 overflow-hidden select-none ${className}`;

  if (resolvedSrc && !imgFailed) {
    return (
      <div className={`${baseBox} border border-[#CBD5E1] bg-[#EEF4FA]`}>
        <img
          src={resolvedSrc}
          alt={`Passport photograph of ${displayName}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={`Avatar for ${displayName}`}
      className={`${baseBox} bg-gradient-to-br from-[#0F294A] to-[#1E3A5F] text-white font-bold flex items-center justify-center border border-[#0F294A]/25`}
    >
      {getInitials(displayName)}
    </div>
  );
};
