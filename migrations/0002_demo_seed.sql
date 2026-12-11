INSERT OR IGNORE INTO patients (id, patient_code, full_name, age, sex, phone, preferred_language, village_or_area)
VALUES
('p-1001','AP-1001','Ravi Kumar',42,'Male','9000000101','Kannada','Yelahanka'),
('p-1002','AP-1002','Meena Reddy',56,'Female','9000000102','Kannada','Jakkur'),
('p-1003','AP-1003','Imran Shaikh',38,'Male','9000000103','Hindi','Hebbal'),
('p-1004','AP-1004','Lakshmi Devi',63,'Female','9000000104','Kannada','Devanahalli'),
('p-1005','AP-1005','Arjun Nair',49,'Male','9000000105','English','Sahakara Nagar');

INSERT OR IGNORE INTO observations (id, patient_id, kind, value, unit, observed_at, source, verified)
VALUES
('o-1001','p-1001','systolic_bp',138,'mmHg','2026-10-02','manual',1),
('o-1002','p-1001','diastolic_bp',88,'mmHg','2026-10-02','manual',1),
('o-1003','p-1001','fasting_glucose',122,'mg/dL','2026-10-02','lab',1),
('o-1004','p-1001','systolic_bp',154,'mmHg','2026-12-04','manual',1),
('o-1005','p-1001','diastolic_bp',96,'mmHg','2026-12-04','manual',1),
('o-1006','p-1001','fasting_glucose',148,'mg/dL','2026-12-04','lab',1),
('o-1007','p-1002','systolic_bp',166,'mmHg','2026-12-05','manual',1),
('o-1008','p-1002','diastolic_bp',102,'mmHg','2026-12-05','manual',1),
('o-1009','p-1002','hba1c',8.1,'%','2026-11-29','lab',1),
('o-1010','p-1003','systolic_bp',124,'mmHg','2026-12-06','manual',1),
('o-1011','p-1003','diastolic_bp',82,'mmHg','2026-12-06','manual',1),
('o-1012','p-1004','fasting_glucose',132,'mg/dL','2026-12-03','lab',1),
('o-1013','p-1004','systolic_bp',146,'mmHg','2026-12-03','manual',1),
('o-1014','p-1005','systolic_bp',132,'mmHg','2026-12-01','manual',1),
('o-1015','p-1005','diastolic_bp',84,'mmHg','2026-12-01','manual',1);

INSERT OR IGNORE INTO follow_up_tasks (id, patient_id, title, due_date, status, priority, notes)
VALUES
('t-1001','p-1001','Clinical review: repeat BP and assess glucose trend','2026-12-08','open','review','Synthetic demo task; clinician to verify readings and context.'),
('t-1002','p-1002','Clinician review: BP and HbA1c follow-up','2026-12-12','open','urgent','Synthetic demo task; not an autonomous diagnosis.'),
('t-1003','p-1003','Routine preventive check','2026-12-20','open','routine','Synthetic demo task.'),
('t-1004','p-1004','Review glucose result and plan follow-up','2026-12-10','open','review','Synthetic demo task.'),
('t-1005','p-1005','Routine follow-up','2026-12-02','completed','routine','Synthetic demo task.');