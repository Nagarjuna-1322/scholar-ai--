import type {
  EligibilityEvaluation,
  EligibilityStatus,
  Scholarship,
  StudentProfile,
} from '../types/scholarship';
import { indiaToday, isActiveScholarship, validIsoDate, type DeadlineMode } from '../data/catalogLifecycle.ts';

export function getDaysUntilDeadline(isoDate: string): number {
  if (!validIsoDate(isoDate)) return Infinity;
  const todayUtc = Date.parse(indiaToday() + 'T00:00:00Z');
  const [y, m, d] = isoDate.split('-').map(Number);
  const targetUtc = Date.UTC(y, m - 1, d);
  return Math.ceil((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

export function formatDeadlineDisplay(isoDate: string, mode?: DeadlineMode): string {
  if (mode === 'rolling') return 'Rolling applications';
  if (mode === 'varies') return 'Varies by scheme';
  if (!validIsoDate(isoDate)) return 'Check source';
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDeadlineRelative(isoDate: string, mode?: DeadlineMode): string {
  if (mode || !validIsoDate(isoDate)) return 'Check official source';
  const days = getDaysUntilDeadline(isoDate);
  if (days < 0) return 'Cycle closed';
  if (days === 0) return 'Closes today';
  if (days === 1) return '1 day left';
  if (days <= 30) return `${days} days left`;
  const months = Math.round(days / 30);
  return months === 1 ? '~1 month left' : `~${months} months left`;
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatIncomeLakhs(amount: number): string {
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    const formatted = Number.isInteger(lakhs) ? lakhs.toString() : lakhs.toFixed(1);
    return `₹${formatted} Lakh / yr`;
  }
  return `${formatINR(amount)} / yr`;
}

export function evaluateScholarshipEligibility(
  profile: StudentProfile,
  scholarship: Scholarship
): EligibilityEvaluation {
  const matchedCriteria: string[] = [];
  const unmetCriteria: string[] = [];
  const missingInformation: string[] = [];

  const daysLeft = getDaysUntilDeadline(scholarship.deadline);
  const isWindowOpen = isActiveScholarship(scholarship);

  if (!isWindowOpen) {
    unmetCriteria.push(
      'Application window is closed or not currently verified.'
    );
  }

  // 1. Course / Stream match
  const userCourse = profile.course.toLowerCase().trim();
  const eligibleCoursesLower = scholarship.eligible_courses.map((c) => c.toLowerCase());
  const courseMatch =
    !userCourse ||
    eligibleCoursesLower.includes('all') ||
    eligibleCoursesLower.some(
      (c) =>
        c === userCourse ||
        c.includes(userCourse) ||
        userCourse.includes(c) ||
        (userCourse === 'engineering' &&
          (c === 'bachelors' || c === 'technology' || c === 'computer science')) ||
        (userCourse === 'computer science' &&
          (c === 'engineering' || c === 'bachelors' || c === 'technology'))
    );

  if (!userCourse) {
    missingInformation.push('Select your course or stream to verify degree eligibility.');
  } else if (courseMatch) {
    matchedCriteria.push(
      `Course match: Open to ${profile.course} (${scholarship.eligible_courses.slice(0, 3).join(', ')}).`
    );
  } else {
    unmetCriteria.push(
      `Course mismatch: Open to ${scholarship.eligible_courses.join(', ')} (profile lists ${profile.course}).`
    );
  }

  // 2. Family Income Limit
  if (scholarship.income_limit <= 0) {
    missingInformation.push('Check the source for income requirements.');
  } else if (profile.income <= 0) {
    missingInformation.push(
      `Annual family income needed to verify the ${formatIncomeLakhs(scholarship.income_limit)} ceiling.`
    );
  } else if (profile.income <= scholarship.income_limit) {
    matchedCriteria.push(
      `Income criteria met: ${formatINR(profile.income)} is within the ${formatIncomeLakhs(scholarship.income_limit)} ceiling.`
    );
  } else {
    unmetCriteria.push(
      `Income limit exceeded: Maximum allowed is ${formatINR(scholarship.income_limit)}/yr (profile lists ${formatINR(profile.income)}/yr).`
    );
  }

  // 3. Minimum Marks (%)
  const requiredMarks = scholarship.min_marks_percent ?? 0;
  if (requiredMarks <= 0) {
    missingInformation.push('Check the source for academic selection requirements.');
  } else if (profile.marks_percent <= 0) {
    missingInformation.push(`Previous marks (%) needed to verify ${requiredMarks}% cutoff.`);
  } else if (profile.marks_percent >= requiredMarks) {
    matchedCriteria.push(
      `Academic merit met: ${profile.marks_percent}% meets the ${requiredMarks}% minimum cutoff.`
    );
  } else {
    unmetCriteria.push(
      `Minimum marks not met: Requires at least ${requiredMarks}% (profile shows ${profile.marks_percent}%).`
    );
  }

  // 4. Gender Requirement
  if (scholarship.gender_requirement === 'Female') {
    if (profile.gender === 'Prefer not to say' || profile.gender === 'All') {
      missingInformation.push('Gender confirmation needed (women-only scholarship scheme).');
    } else if (profile.gender === 'Female') {
      matchedCriteria.push('Gender criteria met: Eligible for women-in-education scheme.');
    } else {
      unmetCriteria.push('Gender restriction: Exclusively for female students.');
    }
  }

  // 5. State / Domicile
  if (
    scholarship.eligible_states.length > 0 &&
    !scholarship.eligible_states.includes('All India')
  ) {
    if (!profile.state || profile.state === 'All India') {
      missingInformation.push(
        `State domicile confirmation needed (restricted to ${scholarship.eligible_states.join(', ')}).`
      );
    } else {
      const stateMatch = scholarship.eligible_states.some(
        (s) => s.toLowerCase() === profile.state.toLowerCase()
      );
      if (stateMatch) {
        matchedCriteria.push(`Domicile match: Open to residents of ${profile.state}.`);
      } else {
        unmetCriteria.push(
          `State restriction: Reserved for ${scholarship.eligible_states.join(', ')} domicile students.`
        );
      }
    }
  } else {
    matchedCriteria.push('All-India eligibility across all states and UTs.');
  }

  // 6. Social Category
  if (
    scholarship.eligible_categories.length > 0 &&
    !scholarship.eligible_categories.includes('All')
  ) {
    const catMatch = scholarship.eligible_categories.some(
      (c) => c.toLowerCase() === profile.category.toLowerCase()
    );
    if (profile.category === 'Unspecified') {
      missingInformation.push('Select your social category to confirm eligibility.');
    } else if (catMatch) {
      matchedCriteria.push(`Category match: Open to ${profile.category} applicants.`);
    } else {
      unmetCriteria.push(
        `Category restriction: Reserved for ${scholarship.eligible_categories.join(', ')} categories.`
      );
    }
  }

  // 7. Special Conditions
  if (scholarship.disability_required) {
    if (profile.is_specially_abled) {
      matchedCriteria.push('Special criteria met: Specially-abled (≥40% UDID) confirmed.');
    } else {
      unmetCriteria.push(
        'Special requirement: Exclusively for specially-abled students (≥40% UDID certificate).'
      );
    }
  }

  if (scholarship.armed_forces_ward_only) {
    if (profile.is_armed_forces_ward) {
      matchedCriteria.push('Special criteria met: CAPF / Armed Forces ward confirmed.');
    } else {
      unmetCriteria.push(
        'Special requirement: Exclusively for dependent wards of CAPF / Assam Rifles / State Police.'
      );
    }
  }

  // 8. Academic Year Check
  if (scholarship.academic_years && scholarship.academic_years.length > 0) {
    if (!profile.academic_year) missingInformation.push('Select your academic year to verify eligibility.');
    const yearMatch = !!profile.academic_year && scholarship.academic_years.some((y) =>
      profile.academic_year.toLowerCase().includes(y.toLowerCase()) ||
      y.toLowerCase().includes(profile.academic_year.toLowerCase())
    );
    if (yearMatch) {
      matchedCriteria.push(`Academic year match: Open to ${profile.academic_year} students.`);
    } else if (profile.academic_year) {
      missingInformation.push(
        `Primarily targets ${scholarship.academic_years.join(', ')} (profile lists ${profile.academic_year}).`
      );
    }
  }

  if (scholarship.manual_eligibility_notes) missingInformation.push(scholarship.manual_eligibility_notes);

  // 9. Document Readiness
  const userDocsLower = profile.completed_documents.map((d) => d.toLowerCase());
  const missingDocuments = scholarship.required_documents.filter((reqDoc) => {
    const lower = reqDoc.toLowerCase();
    return !userDocsLower.some(
      (u) =>
        u === lower ||
        (lower.includes('income') && u.includes('income')) ||
        (lower.includes('mark sheet') && u.includes('mark sheet')) ||
        (lower.includes('aadhaar') && u.includes('aadhaar')) ||
        (lower.includes('bank') && u.includes('bank')) ||
        (lower.includes('bonafide') && u.includes('bonafide')) ||
        (lower.includes('caste') && u.includes('caste'))
    );
  });

  let status: EligibilityStatus;
  let statusLabel: string;
  let compatibilityScore = 0;
  let summaryReason = '';

  if (unmetCriteria.length > 0) {
    status = 'Not Eligible';
    statusLabel = 'Not eligible based on profile criteria';
    const ratio =
      matchedCriteria.length /
      Math.max(1, matchedCriteria.length + unmetCriteria.length * 2);
    compatibilityScore = Math.max(12, Math.min(48, Math.round(ratio * 60)));
    summaryReason = unmetCriteria[0];
  } else if (missingInformation.length > 0) {
    status = 'Possibly Eligible';
    statusLabel = 'Possibly eligible · verify details';
    compatibilityScore = Math.max(62, Math.min(84, 84 - missingInformation.length * 6));
    summaryReason = missingInformation[0];
  } else {
    status = 'Eligible';
    statusLabel = 'Eligible based on verified criteria';
    let bonus = 0;
    if (profile.marks_percent >= requiredMarks + 10) bonus += 5;
    if (profile.income <= scholarship.income_limit * 0.65) bonus += 5;
    if (missingDocuments.length === 0) bonus += 3;
    compatibilityScore = Math.min(98, 85 + bonus);
    summaryReason = matchedCriteria[0] || 'Meets all verified eligibility requirements.';
  }

  return {
    scholarshipId: scholarship.id,
    status,
    statusLabel,
    compatibilityScore,
    summaryReason,
    matchedCriteria,
    unmetCriteria,
    missingInformation,
    missingDocuments,
    daysLeft,
    isWindowOpen,
  };
}
