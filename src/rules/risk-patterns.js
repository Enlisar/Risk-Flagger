/**
 * Risk Pattern Definitions
 * Categorized patterns for high-precision rule-based detection
 */

const RISK_PATTERNS = {
  // RED RISK - High severity
  red: [
    {
      category: 'Data Sharing',
      patterns: [
        /\bsell\s+(?:your|user|customer|personal)\s+data\b/gi,
        /\bshare\s+(?:your|user|customer|personal)\s+data\s+with\s+third[-\s]?part(?:y|ies)\b/gi,
        /\bthird[-\s]?party\s+(?:data\s+)?sharing\b/gi,
        /\bdata\s+brokers?\b/gi,
        /\bsell\s+to\s+(?:third[-\s]?parties|advertisers|marketers)\b/gi,
        /\bmonetize\s+(?:your|user)\s+data\b/gi,
        /\btransfer\s+(?:your|personal)\s+data\s+without\s+consent\b/gi
      ],
      reason: 'Your data may be sold or shared with third parties'
    },
    {
      category: 'Liability Waivers',
      patterns: [
        /\bno\s+liability\b/gi,
        /\b(?:not|no)\s+responsible\s+for\b/gi,
        /\bas[-\s]?is\s+basis\b/gi,
        /\bwaive\s+(?:all|any)\s+liability\b/gi,
        /\bdisclaim\s+(?:all|any)\s+warranties?\b/gi,
        /\bnot\s+liable\s+for\s+(?:any|all)\s+damages?\b/gi,
        /\bexclude\s+(?:all|any)\s+liability\b/gi
      ],
      reason: 'Company waives responsibility for damages or issues'
    },
    {
      category: 'Auto-Renewal',
      patterns: [
        /\bautomatically\s+renew\b/gi,
        /\bauto[-\s]?renewal\b/gi,
        /\brecurring\s+charge\b/gi,
        /\bauto[-\s]?billing\b/gi,
        /\bcontinuous\s+service\s+unless\s+cancelled\b/gi,
        /\bwill\s+be\s+charged\s+automatically\b/gi,
        /\bautomatic\s+payment\s+renewal\b/gi
      ],
      reason: 'Service will automatically renew and charge you'
    },
    {
      category: 'Arbitration',
      patterns: [
        /\bbinding\s+arbitration\b/gi,
        /\bwaive\s+(?:right\s+to\s+)?(?:class\s+action|jury\s+trial)\b/gi,
        /\bno\s+class\s+action\b/gi,
        /\bmandatory\s+arbitration\b/gi,
        /\bdispute\s+resolution\s+through\s+arbitration\b/gi,
        /\bforgo\s+(?:right\s+to\s+)?(?:class\s+action|jury\s+trial)\b/gi
      ],
      reason: 'You waive your right to sue or join class action lawsuits'
    },
    {
      category: 'Right Modifications',
      patterns: [
        /\bchange\s+terms\s+at\s+any\s+time\b/gi,
        /\bmodify\s+(?:terms|agreement)\s+without\s+notice\b/gi,
        /\breserve\s+the\s+right\s+to\s+modify\b/gi,
        /\bterms\s+may\s+change\s+without\s+notice\b/gi,
        /\bupdate\s+terms\s+at\s+our\s+discretion\b/gi
      ],
      reason: 'Terms can be changed without your consent or notice'
    }
  ],

  // YELLOW RISK - Medium severity
  yellow: [
    {
      category: 'Data Collection',
      patterns: [
        /\btrack\s+(?:your|user)\s+activity\b/gi,
        /\bmonitor\s+(?:your|user)\s+(?:behavior|activity|usage)\b/gi,
        /\bcollect\s+location\s+data\b/gi,
        /\bcollect\s+(?:personal|user)\s+information\b/gi,
        /\banalyze\s+(?:your|user)\s+behavior\b/gi,
        /\bprofile\s+(?:your|users?)\s+(?:interests|preferences)\b/gi,
        /\bcookies?\s+and\s+tracking\s+technologies?\b/gi
      ],
      reason: 'Extensive data collection and tracking'
    },
    {
      category: 'Vague Language',
      patterns: [
        /\bmay\s+(?:use|share|collect|disclose)\s+(?:your|user)\s+data\b/gi,
        /\breserve\s+the\s+right\s+to\s+(?:use|share|collect)\b/gi,
        /\bat\s+our\s+discretion\b/gi,
        /\bwithout\s+limitation\b/gi,
        /\bincluding\s+but\s+not\s+limited\s+to\b/gi
      ],
      reason: 'Vague language allows broad interpretation'
    },
    {
      category: 'Optional Sharing',
      patterns: [
        /\bshare\s+with\s+(?:partners|affiliates|service\s+providers)\b/gi,
        /\bthird[-\s]?party\s+services?\b/gi,
        /\baffiliate\s+companies?\b/gi
      ],
      reason: 'Data may be shared with partners or affiliates'
    }
  ],

  // GREEN - Safe/Neutral (negative patterns)
  green: [
    {
      category: 'Privacy Protections',
      patterns: [
        /\bdo\s+not\s+sell\s+(?:your|user|personal)\s+data\b/gi,
        /\bwe\s+do\s+not\s+share\s+(?:your|personal)\s+data\b/gi,
        /\bprivacy\s+is\s+important\b/gi,
        /\bprotect\s+(?:your|user)\s+privacy\b/gi,
        /\bopt[-\s]?out\s+available\b/gi,
        /\byou\s+can\s+delete\s+your\s+data\b/gi
      ],
      reason: 'Privacy-protective language'
    }
  ]
};

// Export for use in rules engine
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RISK_PATTERNS;
}





