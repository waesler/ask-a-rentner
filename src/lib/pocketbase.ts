import PocketBase from 'pocketbase';

export interface Expert {
  id: string;
  name: string;
  age: number;
  title: string;
  industry: 'architecture' | 'automotive' | 'finance' | 'gardening' | 'other';
  industryLabel: string;
  hourlyRate: number;
  rating: number;
  reviewCount: number;
  avatarUrl: string;
  focusArea: string;
  description: string;
  experienceYears: number;
  available: boolean;
}

// Local high-fidelity mock data matching PocketBase schema
export const MOCK_EXPERTS: Expert[] = [
  {
    id: 'exp_01',
    name: 'Hans-Dieter',
    age: 67,
    title: 'Diplom-Architekt i.R.',
    industry: 'architecture',
    industryLabel: 'Architektur & Bauwesen',
    hourlyRate: 15,
    rating: 4.9,
    reviewCount: 38,
    avatarUrl: '/images/hans.png',
    focusArea: 'Bauschäden, Bauplan-Reviews & Altbausanierung',
    description: 'Über 40 Jahre Erfahrung im Wohnungs- und Industriebau. Mir geht es vor allem darum, aktiv zu bleiben und mein Wissen mit jungen Bauherren zu teilen. Ich helfe Ihnen, Baupläne zu verstehen, Bauschäden vorzubeugen oder Sanierungskosten realistisch einzuschätzen.',
    experienceYears: 42,
    available: true
  },
  {
    id: 'exp_02',
    name: 'Walter',
    age: 71,
    title: 'Kfz-Meister',
    industry: 'automotive',
    industryLabel: 'Automobil & Oldtimer',
    hourlyRate: 10,
    rating: 5.0,
    reviewCount: 54,
    avatarUrl: '/images/walter.png',
    focusArea: 'Oldtimer-Restaurierung, Kaufberatung & Schadensprüfung',
    description: 'Leidenschaftlicher Kfz-Meister im Ruhestand. Ich möchte mein Handwerk an die nächste Generation weitergeben und suche den Austausch mit Gleichgesinnten. Ich berate Sie beim Autokauf oder begutachte Motorschäden aus Leidenschaft für Technik.',
    experienceYears: 48,
    available: true
  },
  {
    id: 'exp_03',
    name: 'Renate',
    age: 69,
    title: 'Ehemalige Steuerberaterin',
    industry: 'finance',
    industryLabel: 'Steuern & Finanzen',
    hourlyRate: 15,
    rating: 4.8,
    reviewCount: 29,
    avatarUrl: '/images/renate.png',
    focusArea: 'Rentner-Steuererklärungen, Altersvorsorge & Rentenberatung',
    description: 'Ich bringe verständliche Struktur in das deutsche Steuerdickicht. Für mich ist diese Beratung eine wunderbare Möglichkeit, geistig fit zu bleiben und Mitmenschen bei komplexen Formularen tatkräftig unter die Arme zu greifen.',
    experienceYears: 35,
    available: true
  },
  {
    id: 'exp_04',
    name: 'Ingrid',
    age: 68,
    title: 'Garten- & Landschaftsplanerin i.R.',
    industry: 'gardening',
    industryLabel: 'Garten & Landschaft',
    hourlyRate: 12,
    rating: 4.7,
    reviewCount: 22,
    avatarUrl: '/images/ingrid.png',
    focusArea: 'Gartenplanung, biologischer Pflanzenschutz & Nutzgärten',
    description: 'Gestalten Sie Ihre grüne Wohlfühloase. Ich teile meine Liebe zur Natur und gebe praktische Kniffe zur Pflege ohne Chemie weiter. Ich freue mich auf nette Kontakte und inspirierende Gartenprojekte.',
    experienceYears: 38,
    available: true
  },
  {
    id: 'exp_05',
    name: 'Gerhard',
    age: 73,
    title: 'Elektroingenieur',
    industry: 'other',
    industryLabel: 'Elektrotechnik & Smart Home',
    hourlyRate: 15,
    rating: 4.9,
    reviewCount: 41,
    avatarUrl: '/images/gerhard.png',
    focusArea: 'Hausinstallationen, Smart-Home-Konzepte & Messungen',
    description: 'Planung von Elektroanlagen bei Umbauten. Da mir die technische Herausforderung fehlt, helfe ich Ihnen gerne bei Berechnungen und Plänen. Es bereitet mir Freude, praktische Sicherheitskniffe zu erklären.',
    experienceYears: 50,
    available: false
  }
];

// Read connection URL from environment variables, fallback to default local instance
const pbUrl = import.meta.env.POCKETBASE_URL || (typeof process !== 'undefined' ? process.env.POCKETBASE_URL : undefined) || 'http://127.0.0.1:8090';
export const pb = new PocketBase(pbUrl);

// Flag to determine if a database URL has been explicitly configured
const hasPbUrl = !!(import.meta.env.POCKETBASE_URL || (typeof process !== 'undefined' && process.env.POCKETBASE_URL));

// Disable client-side auto-cancellation to avoid aborted requests on server
pb.autoCancellation(false);

/**
 * Fetches experts with optional filtering by industry and query.
 * Always executes server-side during SSR.
 */
export async function getExperts(industryFilter?: string, searchQuery?: string): Promise<Expert[]> {
  try {
    // Only attempt database call if the backend environment variable is explicitly set
    if (hasPbUrl) {
      const filters: string[] = [];
      
      if (industryFilter && industryFilter !== 'all') {
        filters.push(`industry = "${industryFilter}"`);
      }
      if (searchQuery) {
        // Sanitize queries for PocketBase syntax
        const query = searchQuery.replace(/"/g, '\\"');
        filters.push(`(name ~ "${query}" || title ~ "${query}" || focusArea ~ "${query}" || description ~ "${query}")`);
      }
      
      const filterString = filters.join(' && ');
      
      const records = await pb.collection('experts').getFullList<any>({
        filter: filterString || undefined,
        sort: '-rating',
      });
      
      if (records && records.length > 0) {
        return records.map(record => ({
          id: record.id,
          name: record.name,
          age: record.age,
          title: record.title,
          industry: record.industry,
          industryLabel: record.industryLabel,
          hourlyRate: record.hourlyRate,
          rating: record.rating,
          reviewCount: record.reviewCount,
          avatarUrl: record.avatarUrl || `https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=256&h=256&fit=crop`,
          focusArea: record.focusArea,
          description: record.description,
          experienceYears: record.experienceYears,
          available: record.available ?? true,
        }));
      }
    }
  } catch (error) {
    console.warn('PocketBase fetch failed or collection is empty. Falling back to local mock data.', error);
  }

  // Fallback to local mock data (applying filters in memory for the prototype)
  let data = [...MOCK_EXPERTS];
  
  if (industryFilter && industryFilter !== 'all') {
    data = data.filter(item => item.industry === industryFilter);
  }
  
  if (searchQuery) {
    const query = searchQuery.toLowerCase().trim();
    data = data.filter(item => 
      item.name.toLowerCase().includes(query) ||
      item.title.toLowerCase().includes(query) ||
      item.focusArea.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      item.industryLabel.toLowerCase().includes(query)
    );
  }
  
  return data;
}

/**
 * Fetches a single expert profile by ID.
 */
export async function getExpertById(id: string): Promise<Expert | undefined> {
  try {
    if (hasPbUrl) {
      const record = await pb.collection('experts').getOne<any>(id);
      if (record) {
        return {
          id: record.id,
          name: record.name,
          age: record.age,
          title: record.title,
          industry: record.industry,
          industryLabel: record.industryLabel,
          hourlyRate: record.hourlyRate,
          rating: record.rating,
          reviewCount: record.reviewCount,
          avatarUrl: record.avatarUrl,
          focusArea: record.focusArea,
          description: record.description,
          experienceYears: record.experienceYears,
          available: record.available ?? true,
        };
      }
    }
  } catch (error) {
    console.warn(`Failed to fetch expert by id ${id} from PocketBase. Falling back to mock data.`, error);
  }
  return MOCK_EXPERTS.find(item => item.id === id);
}
