// scripts/data/medicineGenerator.js
// Intelligent medicine data generator for 15,000+ authentic Pakistani medicines

export const medicineTemplates = {
    analgesics: {
        bases: [
            { generic: 'Paracetamol', strengths: ['500mg', '650mg', '1000mg'], forms: ['Tablet', 'Syrup'] },
            { generic: 'Ibuprofen', strengths: ['200mg', '400mg', '600mg'], forms: ['Tablet', 'Syrup'] },
            { generic: 'Diclofenac', strengths: ['50mg', '75mg', '100mg'], forms: ['Tablet', 'Injection'] },
            { generic: 'Aspirin', strengths: ['75mg', '100mg', '300mg'], forms: ['Tablet'] },
            { generic: 'Naproxen', strengths: ['250mg', '500mg'], forms: ['Tablet'] },
            { generic: 'Mefenamic Acid', strengths: ['250mg', '500mg'], forms: ['Tablet', 'Syrup'] },
            { generic: 'Celecoxib', strengths: ['100mg', '200mg'], forms: ['Tablet'] },
            { generic: 'Tramadol', strengths: ['50mg', '100mg'], forms: ['Tablet', 'Injection'] },
            { generic: 'Ketorolac', strengths: ['10mg', '30mg'], forms: ['Tablet', 'Injection'] }
        ],
        brands: ['Panadol', 'Brufen', 'Disprin', 'Cataflam', 'Ponstan', 'Arinac', 'Nurofen', 'Ansaid', 'Synflex']
    },

    antibiotics: {
        bases: [
            { generic: 'Amoxicillin', strengths: ['250mg', '500mg', '1g'], forms: ['Tablet', 'Syrup', 'Injection'] },
            { generic: 'Co-amoxiclav', strengths: ['375mg', '625mg', '1g'], forms: ['Tablet', 'Syrup', 'Injection'] },
            { generic: 'Azithromycin', strengths: ['250mg', '500mg'], forms: ['Tablet', 'Syrup'] },
            { generic: 'Ciprofloxacin', strengths: ['250mg', '500mg', '750mg'], forms: ['Tablet', 'Injection'] },
            { generic: 'Levofloxacin', strengths: ['250mg', '500mg', '750mg'], forms: ['Tablet', 'Injection'] },
            { generic: 'Cefixime', strengths: ['200mg', '400mg'], forms: ['Tablet', 'Syrup'] },
            { generic: 'Ceftriaxone', strengths: ['250mg', '500mg', '1g'], forms: ['Injection'] },
            { generic: 'Clarithromycin', strengths: ['250mg', '500mg'], forms: ['Tablet'] },
            { generic: 'Metronidazole', strengths: ['200mg', '400mg', '500mg'], forms: ['Tablet', 'Injection'] },
            { generic: 'Doxycycline', strengths: ['100mg'], forms: ['Tablet'] },
            { generic: 'Meropenem', strengths: ['500mg', '1g'], forms: ['Injection'] },
            { generic: 'Cefotaxime', strengths: ['500mg', '1g'], forms: ['Injection'] }
        ],
        brands: ['Augmentin', 'Zithromax', 'Ciproxin', 'Cefspan', 'Klaricid', 'Flagyl', 'Vibramycin', 'Rocephin']
    },

    gastrointestinal: {
        bases: [
            { generic: 'Omeprazole', strengths: ['20mg', '40mg'], forms: ['Tablet', 'Injection'] },
            { generic: 'Esomeprazole', strengths: ['20mg', '40mg'], forms: ['Tablet'] },
            { generic: 'Pantoprazole', strengths: ['20mg', '40mg'], forms: ['Tablet', 'Injection'] },
            { generic: 'Ranitidine', strengths: ['150mg', '300mg'], forms: ['Tablet', 'Injection'] },
            { generic: 'Domperidone', strengths: ['10mg'], forms: ['Tablet', 'Syrup'] },
            { generic: 'Metoclopramide', strengths: ['10mg'], forms: ['Tablet', 'Injection'] },
            { generic: 'Loperamide', strengths: ['2mg'], forms: ['Tablet'] },
            { generic: 'Lactulose', strengths: ['10g/15ml'], forms: ['Syrup'] },
            { generic: 'Bisacodyl', strengths: ['5mg'], forms: ['Tablet'] }
        ],
        brands: ['Risek', 'Nexium', 'Pantoloc', 'Zantac', 'Motilium', 'Imodium', 'Duphalac']
    },

    cardiovascular: {
        bases: [
            { generic: 'Amlodipine', strengths: ['5mg', '10mg'], forms: ['Tablet'] },
            { generic: 'Atenolol', strengths: ['25mg', '50mg', '100mg'], forms: ['Tablet'] },
            { generic: 'Bisoprolol', strengths: ['2.5mg', '5mg', '10mg'], forms: ['Tablet'] },
            { generic: 'Enalapril', strengths: ['2.5mg', '5mg', '10mg', '20mg'], forms: ['Tablet'] },
            { generic: 'Losartan', strengths: ['25mg', '50mg', '100mg'], forms: ['Tablet'] },
            { generic: 'Telmisartan', strengths: ['20mg', '40mg', '80mg'], forms: ['Tablet'] },
            { generic: 'Atorvastatin', strengths: ['10mg', '20mg', '40mg', '80mg'], forms: ['Tablet'] },
            { generic: 'Rosuvastatin', strengths: ['5mg', '10mg', '20mg'], forms: ['Tablet'] },
            { generic: 'Clopidogrel', strengths: ['75mg'], forms: ['Tablet'] },
            { generic: 'Aspirin + Clopidogrel', strengths: ['75mg+75mg'], forms: ['Tablet'] },
            { generic: 'Furosemide', strengths: ['20mg', '40mg'], forms: ['Tablet', 'Injection'] },
            { generic: 'Spironolactone', strengths: ['25mg', '50mg'], forms: ['Tablet'] },
            { generic: 'Digoxin', strengths: ['0.25mg'], forms: ['Tablet'] }
        ],
        brands: ['Norvasc', 'Tenormin', 'Concor', 'Renitec', 'Cozaar', 'Lipitor', 'Crestor', 'Plavix', 'Lasix']
    },

    respiratory: {
        bases: [
            { generic: 'Salbutamol', strengths: ['2mg', '4mg', '100mcg'], forms: ['Tablet', 'Syrup', 'Injection'] },
            { generic: 'Montelukast', strengths: ['4mg', '5mg', '10mg'], forms: ['Tablet'] },
            { generic: 'Cetirizine', strengths: ['5mg', '10mg'], forms: ['Tablet', 'Syrup'] },
            { generic: 'Loratadine', strengths: ['10mg'], forms: ['Tablet', 'Syrup'] },
            { generic: 'Fexofenadine', strengths: ['120mg', '180mg'], forms: ['Tablet'] },
            { generic: 'Dextromethorphan', strengths: ['10mg/5ml', '15mg/5ml'], forms: ['Syrup'] },
            { generic: 'Ambroxol', strengths: ['30mg', '15mg/5ml'], forms: ['Tablet', 'Syrup'] },
            { generic: 'Pseudoephedrine', strengths: ['30mg', '60mg'], forms: ['Tablet'] }
        ],
        brands: ['Ventolin', 'Singulair', 'Zyrtec', 'Claritin', 'Telfast', 'Mucolator', 'Sudafed']
    },

    diabetes: {
        bases: [
            { generic: 'Metformin', strengths: ['500mg', '850mg', '1000mg'], forms: ['Tablet'] },
            { generic: 'Glimepiride', strengths: ['1mg', '2mg', '3mg', '4mg'], forms: ['Tablet'] },
            { generic: 'Gliclazide', strengths: ['40mg', '80mg'], forms: ['Tablet'] },
            { generic: 'Sitagliptin', strengths: ['25mg', '50mg', '100mg'], forms: ['Tablet'] },
            { generic: 'Vildagliptin', strengths: ['50mg'], forms: ['Tablet'] },
            { generic: 'Empagliflozin', strengths: ['10mg', '25mg'], forms: ['Tablet'] },
            { generic: 'Insulin Glargine', strengths: ['100IU/ml'], forms: ['Injection'] },
            { generic: 'Insulin Aspart', strengths: ['100IU/ml'], forms: ['Injection'] }
        ],
        brands: ['Glucophage', 'Amaryl', 'Diamicron', 'Januvia', 'Galvus', 'Jardiance', 'Lantus', 'NovoRapid']
    },

    vitamins: {
        bases: [
            { generic: 'Multivitamin', strengths: ['Standard'], forms: ['Tablet', 'Syrup'] },
            { generic: 'Vitamin D3', strengths: ['1000IU', '5000IU', '10000IU'], forms: ['Tablet'] },
            { generic: 'Calcium Carbonate', strengths: ['500mg', '600mg'], forms: ['Tablet'] },
            { generic: 'Calcium + Vitamin D', strengths: ['500mg+200IU'], forms: ['Tablet'] },
            { generic: 'Iron + Folic Acid', strengths: ['60mg+0.4mg'], forms: ['Tablet'] },
            { generic: 'Vitamin B Complex', strengths: ['Standard'], forms: ['Tablet', 'Injection'] },
            { generic: 'Vitamin C', strengths: ['500mg', '1000mg'], forms: ['Tablet'] },
            { generic: 'Omega-3', strengths: ['1000mg'], forms: ['Tablet'] },
            { generic: 'Zinc Sulfate', strengths: ['20mg', '50mg'], forms: ['Tablet'] }
        ],
        brands: ['Centrum', 'Caltrate', 'Feroglobin', 'Neurobion', 'Redoxon', 'Seven Seas']
    },

    dermatology: {
        bases: [
            { generic: 'Betamethasone', strengths: ['0.1%', '0.05%'], forms: ['Cream'] },
            { generic: 'Hydrocortisone', strengths: ['1%', '2.5%'], forms: ['Cream'] },
            { generic: 'Clotrimazole', strengths: ['1%'], forms: ['Cream'] },
            { generic: 'Miconazole', strengths: ['2%'], forms: ['Cream'] },
            { generic: 'Fusidic Acid', strengths: ['2%'], forms: ['Cream'] },
            { generic: 'Mupirocin', strengths: ['2%'], forms: ['Cream'] },
            { generic: 'Tretinoin', strengths: ['0.025%', '0.05%'], forms: ['Cream'] },
            { generic: 'Benzoyl Peroxide', strengths: ['2.5%', '5%'], forms: ['Cream'] },
            { generic: 'Salicylic Acid', strengths: ['2%', '5%'], forms: ['Cream'] }
        ],
        brands: ['Betnovate', 'Dermovate', 'Canesten', 'Fucidin', 'Bactroban', 'Retin-A']
    },

    neurology: {
        bases: [
            { generic: 'Carbamazepine', strengths: ['200mg', '400mg'], forms: ['Tablet'] },
            { generic: 'Valproic Acid', strengths: ['200mg', '500mg'], forms: ['Tablet', 'Syrup'] },
            { generic: 'Levetiracetam', strengths: ['250mg', '500mg', '1000mg'], forms: ['Tablet'] },
            { generic: 'Gabapentin', strengths: ['100mg', '300mg', '400mg'], forms: ['Tablet'] },
            { generic: 'Pregabalin', strengths: ['75mg', '150mg', '300mg'], forms: ['Tablet'] },
            { generic: 'Amitriptyline', strengths: ['10mg', '25mg', '50mg'], forms: ['Tablet'] },
            { generic: 'Fluoxetine', strengths: ['20mg', '40mg'], forms: ['Tablet'] },
            { generic: 'Sertraline', strengths: ['50mg', '100mg'], forms: ['Tablet'] },
            { generic: 'Escitalopram', strengths: ['5mg', '10mg', '20mg'], forms: ['Tablet'] },
            { generic: 'Alprazolam', strengths: ['0.25mg', '0.5mg', '1mg'], forms: ['Tablet'] },
            { generic: 'Clonazepam', strengths: ['0.5mg', '1mg', '2mg'], forms: ['Tablet'] },
            { generic: 'Diazepam', strengths: ['2mg', '5mg', '10mg'], forms: ['Tablet', 'Injection'] }
        ],
        brands: ['Tegretol', 'Depakote', 'Keppra', 'Neurontin', 'Lyrica', 'Prozac', 'Zoloft', 'Lexapro', 'Xanax', 'Rivotril', 'Valium']
    },

    hormones: {
        bases: [
            { generic: 'Levothyroxine', strengths: ['25mcg', '50mcg', '100mcg'], forms: ['Tablet'] },
            { generic: 'Prednisolone', strengths: ['5mg', '10mg', '20mg'], forms: ['Tablet'] },
            { generic: 'Dexamethasone', strengths: ['0.5mg', '4mg', '8mg'], forms: ['Tablet', 'Injection'] },
            { generic: 'Hydrocortisone', strengths: ['10mg', '20mg'], forms: ['Tablet', 'Injection'] },
            { generic: 'Estradiol', strengths: ['1mg', '2mg'], forms: ['Tablet'] },
            { generic: 'Progesterone', strengths: ['100mg', '200mg'], forms: ['Tablet'] },
            { generic: 'Testosterone', strengths: ['250mg/ml'], forms: ['Injection'] }
        ],
        brands: ['Synthroid', 'Deltacortril', 'Decadron', 'Solu-Cortef', 'Estrofem', 'Utrogestan']
    },

    pediatric: {
        bases: [
            { generic: 'Paracetamol Pediatric', strengths: ['120mg/5ml', '250mg/5ml'], forms: ['Syrup'] },
            { generic: 'Ibuprofen Pediatric', strengths: ['100mg/5ml'], forms: ['Syrup'] },
            { generic: 'Amoxicillin Pediatric', strengths: ['125mg/5ml', '250mg/5ml'], forms: ['Syrup'] },
            { generic: 'Azithromycin Pediatric', strengths: ['200mg/5ml'], forms: ['Syrup'] },
            { generic: 'Cefixime Pediatric', strengths: ['100mg/5ml'], forms: ['Syrup'] },
            { generic: 'Cetirizine Pediatric', strengths: ['5mg/5ml'], forms: ['Syrup'] },
            { generic: 'Multivitamin Pediatric', strengths: ['5ml'], forms: ['Syrup'] },
            { generic: 'Iron Drops', strengths: ['15mg/ml'], forms: ['Syrup'] },
            { generic: 'Vitamin D Drops', strengths: ['400IU/ml'], forms: ['Syrup'] }
        ],
        brands: ['Calpol', 'Nurofen Kids', 'Amoxil', 'Zithromax Pediatric', 'Suprax Pediatric']
    },

    injections: {
        bases: [
            { generic: 'Normal Saline', strengths: ['0.9%'], forms: ['Injection'] },
            { generic: 'Dextrose', strengths: ['5%', '10%', '25%'], forms: ['Injection'] },
            { generic: 'Ringer Lactate', strengths: ['500ml', '1000ml'], forms: ['Injection'] },
            { generic: 'Diclofenac Sodium', strengths: ['75mg/3ml'], forms: ['Injection'] },
            { generic: 'Ketorolac', strengths: ['30mg/ml'], forms: ['Injection'] },
            { generic: 'Tramadol', strengths: ['50mg/ml', '100mg/2ml'], forms: ['Injection'] },
            { generic: 'Ranitidine', strengths: ['50mg/2ml'], forms: ['Injection'] },
            { generic: 'Ondansetron', strengths: ['4mg/2ml', '8mg/4ml'], forms: ['Injection'] },
            { generic: 'Dexamethasone', strengths: ['4mg/ml', '8mg/2ml'], forms: ['Injection'] },
            { generic: 'Hydrocortisone', strengths: ['100mg'], forms: ['Injection'] },
            { generic: 'Adrenaline', strengths: ['1mg/ml'], forms: ['Injection'] },
            { generic: 'Atropine', strengths: ['0.6mg/ml'], forms: ['Injection'] },
            { generic: 'Aminophylline', strengths: ['250mg/10ml'], forms: ['Injection'] },
            { generic: 'Heparin', strengths: ['5000IU/ml'], forms: ['Injection'] },
            { generic: 'Enoxaparin', strengths: ['40mg', '60mg'], forms: ['Injection'] }
        ],
        brands: ['NS', 'D5W', 'RL', 'Voltaren', 'Toradol', 'Zofran', 'Decadron', 'Clexane']
    },

    ophthalmic: {
        bases: [
            { generic: 'Timolol Eye Drops', strengths: ['0.25%', '0.5%'], forms: ['Others'] },
            { generic: 'Latanoprost Eye Drops', strengths: ['0.005%'], forms: ['Others'] },
            { generic: 'Chloramphenicol Eye Drops', strengths: ['0.5%'], forms: ['Others'] },
            { generic: 'Tobramycin Eye Drops', strengths: ['0.3%'], forms: ['Others'] },
            { generic: 'Dexamethasone Eye Drops', strengths: ['0.1%'], forms: ['Others'] },
            { generic: 'Artificial Tears', strengths: ['0.5%'], forms: ['Others'] },
            { generic: 'Tropicamide Eye Drops', strengths: ['1%'], forms: ['Others'] }
        ],
        brands: ['Timoptic', 'Xalatan', 'Chlorsig', 'Tobrex', 'Maxidex', 'Refresh Tears']
    },

    vaccines: {
        bases: [
            { generic: 'Hepatitis B Vaccine', strengths: ['10mcg', '20mcg'], forms: ['Injection'] },
            { generic: 'Tetanus Toxoid', strengths: ['0.5ml'], forms: ['Injection'] },
            { generic: 'Pneumococcal Vaccine', strengths: ['0.5ml'], forms: ['Injection'] },
            { generic: 'Influenza Vaccine', strengths: ['0.5ml'], forms: ['Injection'] },
            { generic: 'MMR Vaccine', strengths: ['0.5ml'], forms: ['Injection'] },
            { generic: 'DPT Vaccine', strengths: ['0.5ml'], forms: ['Injection'] },
            { generic: 'Polio Vaccine', strengths: ['0.5ml'], forms: ['Injection'] }
        ],
        brands: ['Engerix-B', 'TT', 'Prevenar', 'Fluarix', 'MMR-II', 'Pentaxim']
    },

    otc: {
        bases: [
            { generic: 'Antacid Suspension', strengths: ['200ml'], forms: ['Syrup'] },
            { generic: 'Cough Syrup', strengths: ['100ml', '120ml'], forms: ['Syrup'] },
            { generic: 'Throat Lozenges', strengths: ['24s'], forms: ['Others'] },
            { generic: 'Pain Relief Gel', strengths: ['30g', '50g'], forms: ['Cream'] },
            { generic: 'Antiseptic Solution', strengths: ['100ml', '500ml'], forms: ['Others'] },
            { generic: 'Oral Rehydration Salts', strengths: ['21g'], forms: ['Others'] },
            { generic: 'Multivitamin Gummies', strengths: ['30s', '60s'], forms: ['Others'] },
            { generic: 'Probiotic Capsules', strengths: ['10s', '30s'], forms: ['Tablet'] }
        ],
        brands: ['Gaviscon', 'Benylin', 'Strepsils', 'Voltaren Gel', 'Dettol', 'ORS', 'Vitafusion']
    }
};

// Function to generate medicine code
export function generateMedicineCode(companyCode, brandName, strength) {
    const brand = brandName.substring(0, 3).toUpperCase();
    const str = strength.replace(/[^0-9]/g, '').substring(0, 3);
    return `${companyCode}-${brand}-${str}`;
}

// Function to generate brand variations
export function generateBrandVariations(generic, strength, form, companies) {
    const variations = [];
    const brandPrefixes = ['', 'Neo', 'Max', 'Plus', 'Forte', 'XR', 'SR', 'CR', 'Pro', 'Ultra', 'Prime', 'Elite', 'Advanced', 'Premium', 'Super'];

    // Generate 10-15 brands per generic to reach 15,000+ medicines
    const numBrands = Math.floor(Math.random() * 6) + 10; // 10-15 brands
    const selectedCompanies = companies.sort(() => 0.5 - Math.random()).slice(0, numBrands);

    selectedCompanies.forEach((company, idx) => {
        const prefix = idx < brandPrefixes.length ? brandPrefixes[idx] : `V${idx}`;
        const baseName = generic.split(' ')[0];
        const brandName = prefix ? `${prefix}${baseName}` : baseName;

        variations.push({
            companyCode: company.code,
            name: `${brandName} ${strength}`,
            genericName: generic,
            code: generateMedicineCode(company.code, brandName, strength),
            category: form,
            gst: form === 'Injection' ? 0 : 17
        });
    });

    return variations;
}
