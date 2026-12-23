WITH official(full_name, email) AS (
  VALUES
    ('Trần Huỳnh Quốc Việt', 'quocviet_dng@yahoo.com'),
    ('Nguyễn Văn To', 'tvnguyenms@gmail.com'),
    ('Nguyễn Văn Thiện', 'thienmynguyen143@gmail.com'),
    ('Nguyễn Hoàng Phú', 'msnguyenhoangphu@gmail.com'),
    ('Trà Phục', 'phuctrang6170@yahoo.com.vn'),
    ('Huỳnh Thành Tín', 'thanhtinsg@gmail.com')
)
UPDATE pastors AS p
SET email = official.email
FROM official
WHERE lower(trim(p.full_name)) = lower(official.full_name);
