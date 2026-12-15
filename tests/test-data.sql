insert into ApartmentTypes
(name       , service_rate) values
('Standard' , 5000        );

insert into Apartments
(id  , area, type_id) values
(101 , 50  , 1      ),
(102 , 55  , 1      );

insert into FeeStates
(name) values
('parking'),
('management'),
('service');
