// The categories the backend accepts, in the order the programme is presented.
export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export const CATEGORY_META = {
  concert: {
    label: 'Concerts',
    blurb: 'Orchestral evenings, rock nights and intimate acoustic sets.',
  },
  conference: {
    label: 'Conferences',
    blurb: 'Industry summits and technical gatherings for the year ahead.',
  },
  sports: {
    label: 'Sport',
    blurb: 'Stadium fixtures and championship days.',
  },
  theatre: {
    label: 'Theatre',
    blurb: 'Classical drama, contemporary staging and reimagined plays.',
  },
};

export const STATUS_STYLES = {
  confirmed: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  cancelled: 'border-stone-200 bg-stone-100 text-stone-600',
};
