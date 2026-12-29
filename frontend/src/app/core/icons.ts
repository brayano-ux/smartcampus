import { inject, provideAppInitializer } from '@angular/core';
import { FaConfig, FaIconLibrary } from '@fortawesome/angular-fontawesome';
import * as far from '@fortawesome/free-regular-svg-icons';
import * as fas from '@fortawesome/free-solid-svg-icons';

/**
 * Registre central des icônes Font Awesome utilisées par l'application.
 * Seules ces icônes sont embarquées (tree-shaking) ; dans les templates :
 *   <fa-icon icon="calendar-days" />           (solide, préfixe par défaut)
 *   <fa-icon [icon]="['far', 'bell']" />       (régulière)
 * Les icônes renvoyées par l'API (DashboardCard.icon, ex. "chart-line") sont résolues ici.
 */
const SOLID_ICONS = [
  fas.faHouse, fas.faGauge, fas.faUser, fas.faUsers, fas.faUserGraduate, fas.faChalkboardUser,
  fas.faCalendarDays, fas.faCalendarWeek, fas.faCalendarCheck, fas.faCalendarPlus, fas.faClock,
  fas.faBook, fas.faBookOpen, fas.faBookBookmark, fas.faGraduationCap, fas.faChartLine, fas.faChartPie,
  fas.faUserClock, fas.faMoneyBillWave, fas.faWallet, fas.faCoins, fas.faReceipt, fas.faFileLines,
  fas.faFileSignature, fas.faCommentDots, fas.faComments, fas.faBullhorn, fas.faBell, fas.faPeopleGroup,
  fas.faBuilding, fas.faBuildingColumns, fas.faLayerGroup, fas.faSitemap, fas.faDoorOpen, fas.faClipboardList,
  fas.faClipboardCheck, fas.faClipboardUser, fas.faListCheck, fas.faPenToSquare, fas.faPen, fas.faTrash,
  fas.faPlus, fas.faMagnifyingGlass, fas.faFilter, fas.faCheck, fas.faXmark, fas.faCircleCheck,
  fas.faCircleXmark, fas.faTriangleExclamation, fas.faCircleInfo, fas.faCircleQuestion, fas.faRightFromBracket,
  fas.faRightToBracket, fas.faBars, fas.faChevronLeft, fas.faChevronRight, fas.faChevronDown, fas.faEye,
  fas.faThumbtack, fas.faEnvelope, fas.faPhone, fas.faLocationDot, fas.faIdCard, fas.faLock, fas.faShieldHalved,
  fas.faArrowRight, fas.faArrowLeft, fas.faRotate, fas.faSpinner, fas.faFloppyDisk, fas.faUserPlus,
  fas.faUserCheck, fas.faUserSlash, fas.faUserTie, fas.faUserShield, fas.faUserGear, fas.faBan,
  fas.faCheckDouble, fas.faInbox, fas.faTicket, fas.faHandshake, fas.faSchool, fas.faStar, fas.faPaperPlane,
  fas.faGear, fas.faKey, fas.faHourglassHalf, fas.faArrowUpRightFromSquare, fas.faAward, fas.faMedal,
  fas.faLaptop, fas.faMobileScreen, fas.faBolt, fas.faTableCells, fas.faCompass, fas.faCalendarXmark,
  fas.faPersonChalkboard, fas.faBookOpenReader, fas.faUserXmark, fas.faEllipsisVertical, fas.faHeart,
  fas.faRotateLeft, fas.faCircleExclamation, fas.faFolderOpen, fas.faGlobe, fas.faHandHolding,
  fas.faHandPointer,
];

const REGULAR_ICONS = [
  far.faBell, far.faCalendar, far.faEnvelope, far.faFolderOpen, far.faCircleCheck, far.faClock,
  far.faFaceSmile, far.faUser, far.faFileLines, far.faCompass, far.faCommentDots, far.faEye,
];

export function provideIcons() {
  return provideAppInitializer(() => {
    const library = inject(FaIconLibrary);
    const config = inject(FaConfig);
    library.addIcons(...SOLID_ICONS, ...REGULAR_ICONS);
    config.defaultPrefix = 'fas';
    config.fixedWidth = true;
    config.fallbackIcon = fas.faCircleInfo;
  });
}
