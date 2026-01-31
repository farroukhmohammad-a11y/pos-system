export const styles = {
  // Layout styles
  container: {
    minHeight: '100vh',
    backgroundColor: '#f5f5f5',
    padding: '20px',
    fontFamily: '"Segoe UI", "Droid Arabic Kufi", sans-serif'
  },

  // Header styles
  header: {
    backgroundColor: '#2c3e50',
    color: 'white',
    padding: '20px',
    marginBottom: '20px',
    borderRadius: '10px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
  },

  // Card styles
  card: {
    backgroundColor: 'white',
    borderRadius: '10px',
    padding: '20px',
    marginBottom: '20px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
  },

  // Button styles
  button: {
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '5px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold',
    transition: 'background-color 0.3s'
  },

  buttonHover: {
    backgroundColor: '#2980b9'
  },

  buttonPrimary: {
    backgroundColor: '#27ae60'
  },

  buttonPrimaryHover: {
    backgroundColor: '#219653'
  },

  buttonDanger: {
    backgroundColor: '#e74c3c'
  },

  buttonDangerHover: {
    backgroundColor: '#c0392b'
  },

  buttonWarning: {
    backgroundColor: '#f39c12'
  },

  buttonWarningHover: {
    backgroundColor: '#d68910'
  },

  // Input styles
  input: {
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '5px',
    fontSize: '14px',
    width: '100%',
    marginBottom: '10px'
  },

  select: {
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '5px',
    fontSize: '14px',
    width: '100%',
    marginBottom: '10px',
    backgroundColor: 'white'
  },

  label: {
    display: 'block',
    marginBottom: '5px',
    fontWeight: 'bold',
    color: '#333'
  },

  // Table styles
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginTop: '20px'
  },

  tableHeader: {
    backgroundColor: '#34495e',
    color: 'white',
    padding: '12px',
    textAlign: 'right',
    borderBottom: '2px solid #ddd'
  },

  tableCell: {
    padding: '10px',
    borderBottom: '1px solid #ddd',
    textAlign: 'right'
  },

  tableRowHover: {
    backgroundColor: '#f9f9f9'
  },

  // Grid styles
  grid: {
    display: 'grid',
    gap: '20px'
  },

  grid2: {
    gridTemplateColumns: 'repeat(2, 1fr)'
  },

  grid3: {
    gridTemplateColumns: 'repeat(3, 1fr)'
  },

  grid4: {
    gridTemplateColumns: 'repeat(4, 1fr)'
  },

  // Flex styles
  flex: {
    display: 'flex'
  },

  flexCol: {
    flexDirection: 'column'
  },

  flexRow: {
    flexDirection: 'row'
  },

  justifyBetween: {
    justifyContent: 'space-between'
  },

  justifyCenter: {
    justifyContent: 'center'
  },

  alignCenter: {
    alignItems: 'center'
  },

  // Margin & Padding
  m1: { margin: '5px' },
  m2: { margin: '10px' },
  m3: { margin: '15px' },
  m4: { margin: '20px' },

  mt1: { marginTop: '5px' },
  mt2: { marginTop: '10px' },
  mt3: { marginTop: '15px' },
  mt4: { marginTop: '20px' },

  mb1: { marginBottom: '5px' },
  mb2: { marginBottom: '10px' },
  mb3: { marginBottom: '15px' },
  mb4: { marginBottom: '20px' },

  p1: { padding: '5px' },
  p2: { padding: '10px' },
  p3: { padding: '15px' },
  p4: { padding: '20px' },

  // Text styles
  textCenter: { textAlign: 'center' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },

  textBold: { fontWeight: 'bold' },
  textLight: { fontWeight: '300' },

  textSmall: { fontSize: '12px' },
  textMedium: { fontSize: '14px' },
  textLarge: { fontSize: '16px' },
  textXLarge: { fontSize: '18px' },
  textXXLarge: { fontSize: '24px' },

  textPrimary: { color: '#3498db' },
  textSuccess: { color: '#27ae60' },
  textDanger: { color: '#e74c3c' },
  textWarning: { color: '#f39c12' },
  textMuted: { color: '#7f8c8d' },

  // Badge styles
  badge: {
    display: 'inline-block',
    padding: '3px 8px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 'bold'
  },

  badgeSuccess: {
    backgroundColor: '#d5f4e6',
    color: '#27ae60'
  },

  badgeWarning: {
    backgroundColor: '#fef9e7',
    color: '#f39c12'
  },

  badgeDanger: {
    backgroundColor: '#fdeaea',
    color: '#e74c3c'
  },

  badgeInfo: {
    backgroundColor: '#e8f4fd',
    color: '#3498db'
  },

  // Modal styles
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000
  },

  modalContent: {
    backgroundColor: 'white',
    borderRadius: '10px',
    padding: '30px',
    maxWidth: '500px',
    width: '90%',
    maxHeight: '90vh',
    overflowY: 'auto'
  },

  // POS specific styles
  posContainer: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: '20px',
    height: 'calc(100vh - 120px)'
  },

  posProductsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
    gap: '15px',
    overflowY: 'auto',
    padding: '10px'
  },

  posProductCard: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '15px',
    textAlign: 'center',
    cursor: 'pointer',
    boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
    transition: 'transform 0.2s'
  },

  posCartItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px',
    borderBottom: '1px solid #eee'
  },

  // Loading spinner
  spinner: {
    border: '3px solid #f3f3f3',
    borderTop: '3px solid #3498db',
    borderRadius: '50%',
    width: '30px',
    height: '30px',
    animation: 'spin 1s linear infinite'
  },

  // Animation keyframes (as string for inline style)
  spinAnimation: `
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `
};

// Helper function to merge styles
export const mergeStyles = (...styleObjects) => {
  return Object.assign({}, ...styleObjects);
};